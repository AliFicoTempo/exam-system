import { pool } from "@/lib/db/pool";
import { HttpError } from "@/lib/http";
import { participantSchema, type ParticipantInput } from "@/lib/validators/participant.schema";

export async function validateParticipantRegistration(
  input: unknown,
): Promise<{ valid: true } | { valid: false; message: string; whatsappUrl?: string }> {
  const participant = participantSchema.parse(input);
  const normalizedEmail = participant.email.trim().toLowerCase();
  const areaResult = await pool.query(
    `SELECT area_id FROM db_area WHERE area_id = $1`,
    [participant.nik.slice(0, 6)],
  );
  if (areaResult.rowCount === 0) {
    throw new HttpError("Enam digit awal NIK tidak terdaftar pada data wilayah.", 400);
  }

  const existing = await pool.query(
    `SELECT participant_id
     FROM db_participants
     WHERE nik = $1 OR phone = $2 OR LOWER(BTRIM(email)) = $3
     LIMIT 1`,
    [participant.nik, participant.phone, normalizedEmail],
  );
  if (existing.rows.length > 0) {
    return {
      valid: false,
      message: "Data telah terdaftar atau ujian telah pernah diikuti. Hubungi admin untuk meminta PDF hasil ujian.",
      whatsappUrl: process.env.ADMIN_WHATSAPP_URL,
    };
  }
  return { valid: true };
}

export function parseParticipant(input: unknown): ParticipantInput {
  return participantSchema.parse(input);
}
