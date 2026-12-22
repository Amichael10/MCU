"use client";

import type { UIMessage } from "ai";
import { Compass, Film, GitCommitHorizontal, Sparkles, XCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { GraphNode } from "@/lib/graph/types";
import { ToolCallCard } from "@/components/ui/tool-call-card";
import { cn } from "@/lib/utils";
import { CitationChip } from "./CitationChip";

interface ChatMessageProps {
  message: UIMessage;
  nodeMap: Map<string, GraphNode>;
}

const CITATION_REGEX = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;

function extractCitedNodes(
  text: string,
  nodeMap: Map<string, GraphNode>
): GraphNode[] {
  const seen = new Set<string>();
  const found: GraphNode[] = [];
  for (const match of text.matchAll(CITATION_REGEX)) {
    const id = match[2]?.trim();
    if (id && !seen.has(id) && nodeMap.has(id)) {
      seen.add(id);
      found.push(nodeMap.get(id)!);
    }
  }
  return found;
}

function stripCitationSyntaxToReadable(text: string): string {
  return text.replace(CITATION_REGEX, "**$1**");
}

function getToolIcon(toolName: string) {
  switch (toolName) {
    case "focus_path":
      return <GitCommitHorizontal className="h-3.5 w-3.5 text-sky-400" />;
    case "show_film":
      return <Film className="h-3.5 w-3.5 text-amber-400" />;
    case "show_timeline":
      return <Compass className="h-3.5 w-3.5 text-emerald-400" />;
    case "clear_highlight":
      return <XCircle className="h-3.5 w-3.5 text-muted-foreground" />;
    default:
      return <Sparkles className="h-3.5 w-3.5 text-sky-400" />;
  }
}

export function ChatMessage({ message, nodeMap }: ChatMessageProps) {
  const isUser = message.role === "user";

  const textParts: string[] = [];
  const toolParts: Array<{
    key: string;
    name: string;
    state: string;
    input?: unknown;
    output?: unknown;
  }> = [];

  for (let i = 0; i < message.parts.length; i += 1) {
    const part = message.parts[i] as Record<string, unknown>;
    if (part.type === "text" && typeof part.text === "string") {
      textParts.push(part.text);
    } else if (typeof part.type === "string" && part.type.startsWith("tool-")) {
      toolParts.push({
        key: `${message.id}-tool-${i}`,
        name: part.type.replace(/^tool-/, ""),
        state: String(part.state ?? "input-available"),
        input: part.input,
        output: part.output,
      });
    }
  }

  const fullText = textParts.join("\n").trim();
  const citedNodes = isUser ? [] : extractCitedNodes(fullText, nodeMap);
  const displayMarkdown = isUser
    ? fullText
    : stripCitationSyntaxToReadable(fullText);

  // Also include nodes highlighted via tool output as clickable citation chips
  const toolCitedNodes: GraphNode[] = [];
  const citedIds = new Set(citedNodes.map((n) => n.id));
  for (const tp of toolParts) {
    const out = tp.output as { nodeIds?: string[]; filmId?: string } | undefined;
    if (out?.nodeIds) {
      for (const id of out.nodeIds) {
        if (!citedIds.has(id) && nodeMap.has(id)) {
          citedIds.add(id);
          toolCitedNodes.push(nodeMap.get(id)!);
        }
      }
    }
    if (out?.filmId && !citedIds.has(out.filmId) && nodeMap.has(out.filmId)) {
      citedIds.add(out.filmId);
      toolCitedNodes.push(nodeMap.get(out.filmId)!);
    }
  }

  const allCitations = [...citedNodes, ...toolCitedNodes].slice(0, 10);

  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        isUser ? "items-end" : "items-start"
      )}
    >
      {/* AffectUI Tool Call Cards showing how the bot drove the canvas */}
      {!isUser && toolParts.length > 0 && (
        <div className="w-full min-w-0 space-y-1.5 overflow-hidden">
          {toolParts.map((tp) => {
            const out = tp.output as { reason?: string } | undefined;
            const status =
              tp.state === "output-available"
                ? "success"
                : tp.state === "output-error"
                  ? "error"
                  : "running";
            return (
              <ToolCallCard
                key={tp.key}
                name={tp.name}
                summary={out?.reason || `Updating canvas (${tp.name})`}
                icon={getToolIcon(tp.name)}
                status={status}
                args={tp.input}
                result={tp.output}
              />
            );
          })}
        </div>
      )}

      {displayMarkdown && (
        <div
          className={cn(
            "min-w-0 max-w-full overflow-hidden rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
            isUser
              ? "bg-[#09090B] text-white"
              : "w-full border border-[#e6e6e6] bg-[#fafafa] text-[#191A1E]"
          )}
        >
          <div className="max-w-none break-words [&>p]:my-1.5 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0 [&>ul]:my-1.5 [&>ul]:list-disc [&>ul]:pl-4">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {displayMarkdown}
            </ReactMarkdown>
          </div>

          {!isUser && allCitations.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-black/8 pt-2">
              {allCitations.map((node) => (
                <CitationChip key={node.id} node={node} showWikiLink />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
