import { z } from "zod";

export const aiOutputSchema = z.object({
  disc_summary: z.string().trim().min(1).max(4000),
  disc_pros: z.array(z.string().trim().min(1).max(1000)).min(2).max(5),
  disc_cons: z.array(z.string().trim().min(1).max(1000)).min(2).max(5),
  strength_tagline: z.string().trim().min(1).max(300),
  strength_text: z.string().trim().min(1).max(4000),
  weakness_tagline: z.string().trim().min(1).max(300),
  weakness_text: z.string().trim().min(1).max(4000),
  development_tagline: z.string().trim().min(1).max(300),
  development_text: z.string().trim().min(1).max(4000),
}).strict();

export type AiOutput = z.infer<typeof aiOutputSchema>;

export const AI_OUTPUT_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    disc_summary: { type: "string", minLength: 1, maxLength: 4000 },
    disc_pros: {
      type: "array",
      items: { type: "string", minLength: 1, maxLength: 1000 },
      minItems: 2,
      maxItems: 5,
    },
    disc_cons: {
      type: "array",
      items: { type: "string", minLength: 1, maxLength: 1000 },
      minItems: 2,
      maxItems: 5,
    },
    strength_tagline: { type: "string", minLength: 1, maxLength: 300 },
    strength_text: { type: "string", minLength: 1, maxLength: 4000 },
    weakness_tagline: { type: "string", minLength: 1, maxLength: 300 },
    weakness_text: { type: "string", minLength: 1, maxLength: 4000 },
    development_tagline: { type: "string", minLength: 1, maxLength: 300 },
    development_text: { type: "string", minLength: 1, maxLength: 4000 },
  },
  required: [
    "disc_summary",
    "disc_pros",
    "disc_cons",
    "strength_tagline",
    "strength_text",
    "weakness_tagline",
    "weakness_text",
    "development_tagline",
    "development_text",
  ],
} as const;
