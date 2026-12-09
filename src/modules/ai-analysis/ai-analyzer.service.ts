import { generateWithGemini } from "@/lib/gemini/client";
import { generateWithOpenRouter } from "@/lib/openrouter/client";
import { aiOutputSchema } from "@/lib/validators/ai-output.schema";
import type { AiAnalysisInput, AiAnalysisResult, AiProvider } from "@/types/ai.types";
import { AI_PROMPT_VERSION, buildAiPrompt } from "./prompt.builder";

const GEMINI_RETRY_DELAYS_MS = [1_000, 3_000];
const TRANSIENT_HTTP_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

export function isTransientGeminiError(error: unknown): boolean {
  if (typeof error === "object" && error !== null) {
    if ("status" in error && typeof error.status === "number") {
      return TRANSIENT_HTTP_STATUSES.has(error.status);
    }
    if ("code" in error && typeof error.code === "number") {
      return TRANSIENT_HTTP_STATUSES.has(error.code);
    }
  }

  const message = error instanceof Error ? error.message : "";
  const status = message.match(/"(?:code|status)"\s*:\s*(\d{3})/);
  return status ? TRANSIENT_HTTP_STATUSES.has(Number(status[1])) : false;
}

async function validateResponse(
  provider: AiProvider,
  prompt: ReturnType<typeof buildAiPrompt>,
): Promise<AiAnalysisResult> {
  const completion =
    provider === "gemini"
      ? await generateWithGemini(prompt)
      : await generateWithOpenRouter(prompt);
  let decoded: unknown;
  try {
    const text = completion.text.trim();
    const withoutFence = text
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "");
    const start = withoutFence.indexOf("{");
    const end = withoutFence.lastIndexOf("}");
    decoded = JSON.parse(start >= 0 && end > start ? withoutFence.slice(start, end + 1) : withoutFence);
  } catch {
    throw new Error(`${provider} returned invalid JSON.`);
  }
  const analysis = aiOutputSchema.parse(decoded);
  return {
    analysis,
    provider,
    model: completion.model,
    promptVersion: AI_PROMPT_VERSION,
  };
}

async function analyzeWithGemini(
  prompt: ReturnType<typeof buildAiPrompt>,
): Promise<AiAnalysisResult> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await validateResponse("gemini", prompt);
    } catch (error) {
      const delay = GEMINI_RETRY_DELAYS_MS[attempt];
      if (delay === undefined || !isTransientGeminiError(error)) throw error;
      await new Promise<void>((resolve) => setTimeout(resolve, delay));
    }
  }
}

export async function analyzeAssessment(
  input: AiAnalysisInput,
): Promise<AiAnalysisResult> {
  const prompt = buildAiPrompt(input);
  const failures: string[] = [];
  if (process.env.AI_ENABLED?.trim().toLowerCase() === "false") {
    throw new Error("AI analysis is disabled.");
  }
  const configuredPrimary = process.env.AI_PRIMARY_PROVIDER?.trim().toLowerCase();
  const configuredFallback = process.env.AI_FALLBACK_PROVIDER?.trim().toLowerCase();
  let providerOrder: AiProvider[];
  if (configuredPrimary === "openrouter" || configuredPrimary === "gemini") {
    const primary: AiProvider = configuredPrimary;
    const fallback: AiProvider =
      configuredFallback === "openrouter" || configuredFallback === "gemini"
        ? configuredFallback
        : primary === "gemini"
          ? "openrouter"
          : "gemini";
    providerOrder = primary === fallback ? [primary] : [primary, fallback];
  } else {
    providerOrder = ["gemini", "openrouter"];
  }

  for (const provider of providerOrder) {
    try {
      return provider === "gemini"
        ? await analyzeWithGemini(prompt)
        : await validateResponse(provider, prompt);
    } catch (error) {
      failures.push(
        `${provider}: ${error instanceof Error ? error.message : "request failed"}`,
      );
    }
  }

  throw new Error(`AI analysis failed (${failures.join("; ")}).`);
}
