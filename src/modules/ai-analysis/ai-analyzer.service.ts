import { generateWithGemini } from "@/lib/gemini/client";
import { generateWithOpenRouter } from "@/lib/openrouter/client";
import { aiOutputSchema } from "@/lib/validators/ai-output.schema";
import type { AiAnalysisInput, AiAnalysisResult, AiProvider } from "@/types/ai.types";
import { AI_PROMPT_VERSION, buildAiPrompt } from "./prompt.builder";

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
    decoded = JSON.parse(completion.text);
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

export async function analyzeAssessment(
  input: AiAnalysisInput,
): Promise<AiAnalysisResult> {
  const prompt = buildAiPrompt(input);
  const failures: string[] = [];

  for (const provider of ["gemini", "openrouter"] as const) {
    try {
      return await validateResponse(provider, prompt);
    } catch (error) {
      failures.push(
        `${provider}: ${error instanceof Error ? error.message : "request failed"}`,
      );
    }
  }

  throw new Error(`AI analysis failed (${failures.join("; ")}).`);
}
