"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { AnimatePresence, motion } from "framer-motion";
import { SendHorizontal, Sparkles, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GraphNode } from "@/lib/graph/types";
import { useCanvasStore } from "@/lib/store/canvas-store";
import { useSpoilerStore } from "@/lib/store/spoiler-store";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ThinkingLoader } from "@/components/ui/thinking-loader";
import { ChatMessage } from "./ChatMessage";
import { StarterQuestions } from "./StarterQuestions";

interface ChatPanelProps {
  nodeMap: Map<string, GraphNode>;
}

export function ChatPanel({ nodeMap }: ChatPanelProps) {
  const chatOpen = useCanvasStore((s) => s.chatOpen);
  const setChatOpen = useCanvasStore((s) => s.setChatOpen);
  const applyHighlight = useCanvasStore((s) => s.applyHighlight);
  const clearHighlight = useCanvasStore((s) => s.clearHighlight);
  const setActiveFilmId = useCanvasStore((s) => s.setActiveFilmId);
  const setViewMode = useCanvasStore((s) => s.setViewMode);
  const expandFilmTrays = useCanvasStore((s) => s.expandFilmTrays);

  const [inputValue, setInputValue] = useState("");
  const appliedToolKeysRef = useRef<Set<string>>(new Set());
  const scrollBottomRef = useRef<HTMLDivElement | null>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: () => ({ spoilerCutoff: useSpoilerStore.getState().cutoff }),
      }),
    []
  );

  const { messages, sendMessage, status, error, setMessages } = useChat({
    transport,
  });

  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    for (const msg of messages) {
      if (msg.role !== "assistant") continue;
      msg.parts.forEach((rawPart, idx) => {
        const part = rawPart as Record<string, unknown>;
        if (
          typeof part.type !== "string" ||
          !part.type.startsWith("tool-") ||
          part.state !== "output-available"
        ) {
          return;
        }

        const key = `${msg.id}-${idx}`;
        if (appliedToolKeysRef.current.has(key)) return;
        appliedToolKeysRef.current.add(key);

        const output = part.output as Record<string, unknown> | undefined;
        if (!output) return;

        const action = output.action;
        if (action === "highlight_nodes" || action === "focus_path") {
          const safeNodeIds = Array.isArray(output.nodeIds)
            ? (output.nodeIds as string[]).filter((id) => nodeMap.has(id))
            : [];
          const safeEdgeIds = Array.isArray(output.edgeIds)
            ? (output.edgeIds as string[])
            : [];
          if (safeNodeIds.length > 0) {
            const filmsToExpand = safeNodeIds
              .map((id) => nodeMap.get(id)?.firstAppearance)
              .filter((f): f is string => Boolean(f));
            if (filmsToExpand.length > 0) expandFilmTrays(filmsToExpand);

            applyHighlight({
              nodeIds: safeNodeIds,
              edgeIds: safeEdgeIds,
              ordered: action === "focus_path",
              reason:
                typeof output.reason === "string" ? output.reason : undefined,
            });
          }
        } else if (action === "show_film") {
          const filmId =
            typeof output.filmId === "string" ? output.filmId : null;
          if (filmId && nodeMap.has(filmId)) {
            setActiveFilmId(filmId);
          }
        } else if (action === "show_timeline") {
          const mode = output.viewMode;
          if (mode === "timeline-release" || mode === "timeline-chronology") {
            setViewMode(mode);
          }
        } else if (action === "clear_highlight") {
          clearHighlight();
        }
      });
    }
  }, [
    messages,
    nodeMap,
    applyHighlight,
    clearHighlight,
    setActiveFilmId,
    setViewMode,
    expandFilmTrays,
  ]);

  useEffect(() => {
    scrollBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status, chatOpen]);

  const handleSubmit = (text?: string) => {
    const trimmed = (text ?? inputValue).trim();
    if (!trimmed || isLoading) return;
    setInputValue("");
    if (!chatOpen) setChatOpen(true);
    sendMessage({ text: trimmed });
  };

  return (
    <div
      className={
        chatOpen
          ? "pointer-events-none fixed inset-x-2 bottom-2 z-40 flex flex-col items-end md:inset-x-auto md:bottom-10 md:left-4 md:z-30 md:w-[380px] md:items-start"
          : "pointer-events-none fixed bottom-[118px] right-3 z-30 flex flex-col items-end md:bottom-10 md:left-4 md:right-auto md:w-[380px] md:items-start"
      }
    >
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 10, scale: 0.97, filter: "blur(6px)" }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto mb-2 w-full md:mb-2.5"
          >
            <GlassCard
              tint={0.94}
              blur={6}
              className="flex h-[min(70dvh,460px)] w-full flex-col overflow-hidden rounded-2xl border border-[#e6e6e6] p-0 shadow-2xl md:h-[420px]"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#e6e6e6] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-[#141414]" />
                  <span className="text-xs font-semibold text-[#141414]">
                    MCU Guide
                  </span>
                  <span className="font-mono text-[10px] text-[#8a8984]">
                    · Gemini
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {messages.length > 0 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-full text-[#6f6e69] hover:bg-[#f7f7f7] hover:text-[#141414]"
                      onClick={() => {
                        setMessages([]);
                        clearHighlight();
                      }}
                      aria-label="Clear chat history"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-full text-[#6f6e69] hover:bg-[#f7f7f7] hover:text-[#141414]"
                    onClick={() => setChatOpen(false)}
                    aria-label="Minimize chat"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 px-3.5 py-3">
                <div className="space-y-3.5">
                  {messages.length === 0 ? (
                    <StarterQuestions onSelect={(q) => handleSubmit(q)} />
                  ) : (
                    messages.map((m) => (
                      <ChatMessage key={m.id} message={m} nodeMap={nodeMap} />
                    ))
                  )}

                  {isLoading && (
                    <div className="pt-1">
                      <ThinkingLoader
                        size="sm"
                        variant="pill"
                        phases={[
                          "Checking spoiler shield",
                          "Searching MCU graph",
                          "Updating canvas",
                        ]}
                      />
                    </div>
                  )}

                  {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                      {error.message || "Something went wrong. Please try again."}
                    </div>
                  )}

                  <div ref={scrollBottomRef} />
                </div>
              </ScrollArea>

              {/* Inline composer inside drawer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSubmit();
                }}
                className="flex items-center gap-2 border-t border-[#e6e6e6] bg-white/80 p-2.5"
              >
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask about characters, paths, stones…"
                  aria-label="Ask MCU Guide"
                  className="h-9 border-[#e6e6e6] bg-white text-[16px] text-[#09090B] placeholder:text-[#9699A1] md:h-8 md:text-xs"
                  disabled={isLoading}
                />
                <GlassButton
                  type="submit"
                  size="sm"
                  pull={false}
                  material="tinted"
                  className="h-8 w-8 shrink-0 bg-[#141414] px-0 text-white"
                  disabled={isLoading || !inputValue.trim()}
                  aria-label="Send message"
                >
                  <SendHorizontal className="h-3.5 w-3.5" />
                </GlassButton>
              </form>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact AI Guide Trigger Pill (sits above Chapter Dial on mobile, bottom-left on desktop) */}
      <button
        type="button"
        onClick={() => setChatOpen(!chatOpen)}
        aria-label={chatOpen ? "Close MCU Guide" : "Open MCU Guide"}
        className="pointer-events-auto inline-flex h-9 items-center gap-2 rounded-full border border-[#e6e6e6] bg-white/94 px-3.5 text-xs font-medium text-[#09090B] shadow-[0_8px_24px_-10px_rgba(20,20,20,0.18)] backdrop-blur-xl transition-all hover:border-[#cfcfcf] hover:bg-white active:scale-95 md:h-10 md:px-4"
      >
        <Sparkles className="h-3.5 w-3.5 text-[#E50920]" />
        <span className="md:hidden">{chatOpen ? "Close" : "Ask AI"}</span>
        <span className="hidden md:inline">Ask MCU Guide</span>
      </button>
    </div>
  );
}
