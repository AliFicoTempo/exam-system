import { AI_OUTPUT_JSON_SCHEMA } from "@/lib/validators/ai-output.schema";
import type { BuiltAiPrompt } from "@/modules/ai-analysis/prompt.builder";
import type { AiCompletion } from "@/lib/gemini/client";

interface OpenRouterResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
  error?: { message?: string };
}

export async function generateWithOpenRouter(
  prompt: BuiltAiPrompt,
): Promise<AiCompletion> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OpenRouter is not configured.");
  const models = (process.env.OPENROUTER_MODELS || process.env.OPENROUTER_MODEL || "")
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);
  if (!models.length) throw new Error("OpenRouter has no model configured.");

  const baseUrl = (process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1")
    .replace(/\/+$/, "");
  const siteUrls = [
    process.env.OPENROUTER_SITE_URLS,
    process.env.OPENROUTER_SITE_URL,
    process.env.APP_BASE_URL,
  ].flatMap((value) => (value || "").split(","))
    .map((url) => url.trim().replace(/\/+$/, ""))
    .filter(Boolean)
    .filter((url, index, urls) => urls.indexOf(url) === index);
  const appUrl = process.env.APP_BASE_URL?.trim().replace(/\/+$/, "");
  const referer = appUrl && siteUrls.includes(appUrl)
    ? appUrl
    : siteUrls[0] || "http://localhost:3000";
  let lastError: unknown;
  for (const model of models) {
    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": referer,
          "X-Title": process.env.OPENROUTER_SITE_NAME || "Exam System",
        },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          messages: [
            { role: "system", content: prompt.systemInstruction },
            { role: "user", content: prompt.userPrompt },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "assessment_analysis",
              strict: true,
              schema: AI_OUTPUT_JSON_SCHEMA,
            },
          },
        }),
        signal: AbortSignal.timeout(60_000),
      });

      const payload = (await response.json().catch(() => null)) as OpenRouterResponse | null;
      if (!response.ok) {
        throw new Error(payload?.error?.message || `OpenRouter request failed (${response.status}).`);
      }
      const text = payload?.choices?.[0]?.message?.content;
      if (!text?.trim()) throw new Error("OpenRouter returned an empty response.");
      return { text, model };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("OpenRouter model list returned no usable response.");
}
