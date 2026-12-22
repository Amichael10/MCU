"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, SendHorizontal, Sparkles, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GraphNode } from "@/lib/graph/types";
import { useCanvasStore } from "@/lib/store/canvas-store";
import { useSpoilerStore } from "@/lib/store/spoiler-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

  useEffect(() => {
    if (!chatOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setChatOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [chatOpen, setChatOpen]);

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
          ? "pointer-events-none fixed inset-x-2 bottom-2 z-40 flex flex-col items-end md:inset-x-auto md:bottom-10 md:left-4 md:z-30 md:w-[360px] md:items-start"
          : "pointer-events-none fixed bottom-[118px] right-3 z-30 flex flex-col items-end md:bottom-10 md:left-4 md:right-auto md:w-[360px] md:items-start"
      }
    >
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 10, scale: 0.97, filter: "blur(6px)" }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto mb-2 w-full md:mb-2.5"
          >
            <div className="flex h-[min(68dvh,440px)] w-full flex-col overflow-hidden rounded-2xl border border-[#e6e6e6] bg-white/95 shadow-[0_20px_60px_-18px_rgba(9,9,11,0.22)] backdrop-blur-2xl md:h-[420px]">
              {/* Always-visible Sticky Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-[#e6e6e6] bg-white/95 px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#E50920]" />
                  <span className="truncate text-xs font-semibold text-[#09090B]">
                    MCU Guide
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[#9699A1]">
                    · Gemini
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {messages.length > 0 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-full text-[#6f6e69] hover:bg-[#f5f5f5] hover:text-[#09090B]"
                      onClick={() => {
                        setMessages([]);
                        clearHighlight();
                      }}
                      title="Clear chat"
                      aria-label="Clear chat history"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 rounded-full px-2 text-[11px] font-medium text-[#6f6e69] hover:bg-[#f5f5f5] hover:text-[#09090B]"
                    onClick={() => setChatOpen(false)}
                    title="Minimize chat (Esc)"
                    aria-label="Minimize chat"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                    <span>Minimize</span>
                  </Button>
                </div>
              </div>

              {/* Scrollable Messages — min-h-0 + overflow-x-hidden prevents header collapse & text clipping */}
              <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3.5 py-3">
                <div className="min-w-0 space-y-3.5 break-words">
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
              </div>

              {/* Inline composer inside drawer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSubmit();
                }}
                className="flex shrink-0 items-center gap-2 border-t border-[#e6e6e6] bg-white/95 p-2.5"
              >
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask about characters, paths, stones…"
                  aria-label="Ask MCU Guide"
                  className="h-9 min-w-0 flex-1 border-[#e6e6e6] bg-white text-[16px] text-[#09090B] placeholder:text-[#9699A1] md:h-8 md:text-xs"
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={isLoading || !inputValue.trim()}
                  aria-label="Send message"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#09090B] text-white transition-colors hover:bg-[#E50920] disabled:opacity-40"
                >
                  <SendHorizontal className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact AI Guide Trigger Pill (sits above Chapter Dial on mobile, bottom-left on desktop) */}
      <button
        type="button"
        onClick={() => setChatOpen(!chatOpen)}
        aria-label={chatOpen ? "Minimize MCU Guide" : "Open MCU Guide"}
        className="pointer-events-auto inline-flex h-9 items-center gap-2 rounded-full border border-[#e6e6e6] bg-white/94 px-3.5 text-xs font-medium text-[#09090B] shadow-[0_8px_24px_-10px_rgba(20,20,20,0.18)] backdrop-blur-xl transition-all hover:border-[#cfcfcf] hover:bg-white active:scale-95 md:h-10 md:px-4"
      >
        {chatOpen ? (
          <>
            <X className="h-3.5 w-3.5 text-[#6f6e69]" />
            <span>Minimize</span>
          </>
        ) : (
          <>
            <Sparkles className="h-3.5 w-3.5 text-[#E50920]" />
            <span className="md:hidden">Ask AI</span>
            <span className="hidden md:inline">Ask MCU Guide</span>
          </>
        )}
      </button>
    </div>
  );
}
