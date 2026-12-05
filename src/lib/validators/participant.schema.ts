import { z } from "zod";

export const participantSchema = z.object({
  full_name: z.string().trim().min(1).max(160),
  nik: z.string().regex(/^\d{16}$/),
  birth_place: z.string().trim().min(1).max(120),
  full_address: z.string().trim().min(1),
  phone: z.string().regex(/^62\d{9,12}$/),
  email: z.string().trim().email().max(254),
  date_of_birth: z.coerce.date().max(new Date()),
});

export type ParticipantInput = z.infer<typeof participantSchema>;
