import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  type UIMessage,
} from "ai";
import { z } from "zod";
import {
  detectHiddenSpoilerMention,
  filterGraphBySpoiler,
} from "@/lib/graph/filter-by-spoiler";
import { loadLocalGraph } from "@/lib/graph/load";
import { buildSystemPrompt } from "@/lib/rag/prompt";
import { checkRateLimit } from "@/lib/rag/rate-limit";
import { retrieveContext } from "@/lib/rag/retrieve";
import { createCanvasTools } from "@/lib/rag/tools";

export const maxDuration = 30;

const ChatRequestSchema = z.object({
  messages: z.array(z.any()).min(1).max(40),
  spoilerCutoff: z.string().default("film:the-avengers-2012"),
});

function extractTextFromUIMessage(msg: UIMessage | undefined): string {
  if (!msg) return "";
  if (Array.isArray(msg.parts)) {
    return msg.parts
      .filter(
        (p): p is { type: "text"; text: string } =>
          p.type === "text" && typeof p.text === "string"
      )
      .map((p) => p.text)
      .join(" ");
  }
  return "";
}

function createStaticTextStreamResponse(text: string): Response {
  const stream = createUIMessageStream({
    execute: ({ writer }) => {
      const id = `spoiler-guard-${Date.now()}`;
      writer.write({ type: "text-start", id });
      writer.write({ type: "text-delta", id, delta: text });
      writer.write({ type: "text-end", id });
    },
  });
  return createUIMessageStreamResponse({ stream });
}

export async function POST(req: Request) {
  // 1. Rate limiting
  const forwardedFor = req.headers.get("x-forwarded-for");
  const clientIp = forwardedFor?.split(",")[0]?.trim() || "local-client";
  const rate = checkRateLimit(clientIp, 25, 60_000);
  if (!rate.allowed) {
    return Response.json(
      { error: "Rate limit exceeded. Please wait a moment before asking again." },
      { status: 429 }
    );
  }

  // 2. Parse and validate request
  let parsedBody: z.infer<typeof ChatRequestSchema>;
  try {
    const json = await req.json();
    parsedBody = ChatRequestSchema.parse(json);
  } catch {
    return Response.json({ error: "Invalid chat request body." }, { status: 400 });
  }

  // Cap conversation history to last 10 messages to control token cost
  const uiMessages = (parsedBody.messages as UIMessage[]).slice(-10);
  const lastUserMessage = [...uiMessages]
    .reverse()
    .find((m) => m.role === "user");
  const userQuery = extractTextFromUIMessage(lastUserMessage);

  // 3. Load graph & enforce spoiler cutoff strictly BEFORE retrieval or LLM call
  const graph = loadLocalGraph();
  const filtered = filterGraphBySpoiler(graph, parsedBody.spoilerCutoff);

  // 4. Hard spoiler guard: if the user asks directly about hidden content,
  // refuse cleanly without leaking anything and without highlighting hidden nodes.
  const spoilerCheck = detectHiddenSpoilerMention(userQuery, filtered, graph);
  if (spoilerCheck.mentionsHidden) {
    const release = graph.releases.find((r) => r.id === parsedBody.spoilerCutoff);
    const cutoffName =
      parsedBody.spoilerCutoff === "none"
        ? "no MCU films watched yet"
        : release
          ? `${release.title} (${release.year})`
          : parsedBody.spoilerCutoff;

    return createStaticTextStreamResponse(
      `I can't show that yet — your spoiler settings are currently set to **${cutoffName}**, so later MCU reveals are hidden from the canvas, search, and chat.\n\nIf you've watched further in the Infinity Saga, click the **Spoiler Shield** button in the top header to update your watched cutoff or choose **"I've seen everything"**.`
    );
  }

  // 5. Retrieve spoiler-safe context
  const context = await retrieveContext(userQuery, filtered, 8);

  // 6. Check Gemini API key
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    // Helpful graceful fallback when no API key is configured yet
    const topNodes = context.nodes.slice(0, 4);
    const links = topNodes.map((n) => `[[${n.label}|${n.id}]]`).join(", ");
    return createStaticTextStreamResponse(
      `Gemini API key is not configured yet (\`GOOGLE_GENERATIVE_AI_API_KEY\` in \`.env.local\`).\n\nBased on your local Phase 1 dataset, here are the closest visible entries for your question: ${links || "no direct matches found"}. Add your free Gemini API key to enable live streaming answers and canvas tool calling.`
    );
  }

  const googleProvider = createGoogleGenerativeAI({ apiKey });
  const modelName = process.env.CHAT_MODEL || "gemini-3.5-flash-lite";

  const systemPrompt = buildSystemPrompt({
    context,
    cutoff: parsedBody.spoilerCutoff,
    releases: graph.releases,
  });

  const tools = createCanvasTools(filtered);

  const result = streamText({
    model: googleProvider(modelName),
    system: systemPrompt,
    messages: await convertToModelMessages(uiMessages),
    tools,
    stopWhen: stepCountIs(4),
    maxOutputTokens: 900,
    temperature: 0.2,
  });

  return result.toUIMessageStreamResponse();
}
