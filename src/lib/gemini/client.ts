import { GoogleGenAI } from "@google/genai";
import { AI_OUTPUT_JSON_SCHEMA } from "@/lib/validators/ai-output.schema";
import type { BuiltAiPrompt } from "@/modules/ai-analysis/prompt.builder";

export interface AiCompletion {
  text: string;
  model: string;
}

export async function generateWithGemini(prompt: BuiltAiPrompt): Promise<AiCompletion> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Gemini is not configured.");

  const models = (process.env.GEMINI_MODELS || process.env.GEMINI_MODEL || "gemini-2.5-flash")
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);
  const client = new GoogleGenAI({ apiKey });
  let lastError: unknown;
  for (const model of models) {
    try {
      const response = await client.models.generateContent({
        model,
        contents: prompt.userPrompt,
        config: {
          systemInstruction: prompt.systemInstruction,
          responseMimeType: "application/json",
          responseJsonSchema: AI_OUTPUT_JSON_SCHEMA,
          temperature: 0.4,
        },
      });
      const text = response.text;
      if (!text?.trim()) throw new Error("Gemini returned an empty response.");
      return { text, model };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Gemini model list returned no usable response.");
}
