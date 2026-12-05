import { z } from "zod";

export const questionSchema = z.object({
  question_id: z.string().trim().min(1).max(10),
  type_id: z.string().trim().min(1).max(20),
  question_text: z.string().trim().min(1),
  question_url: z.string().url().nullable().optional(),
  is_scored: z.boolean(),
  answers: z.array(
    z.object({
      answer_id: z.string().trim().min(1).max(15),
      answer_text: z.string().trim().min(1),
      answer_url: z.string().url().nullable().optional(),
      is_true: z.boolean(),
      values: z.array(
        z.object({
          subcat_id: z.string().trim().min(1).max(8),
          subcat_value: z.number().nonnegative().max(999_999.99).multipleOf(0.01),
        }),
      ),
    }),
  ),
});

export type QuestionInput = z.infer<typeof questionSchema>;
