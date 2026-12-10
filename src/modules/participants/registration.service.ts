import { pool } from "@/lib/db/pool";
import { HttpError } from "@/lib/http";
import { participantSchema, type ParticipantInput } from "@/lib/validators/participant.schema";
import { privatePdfExists } from "@/lib/tigris/client";
import { createResultAccessToken } from "@/lib/security/result-access-token";

export async function validateParticipantRegistration(
  input: unknown,
): Promise<{ valid: true } | { valid: false; message: string; whatsappUrl?: string; latestPdfUrl?: string }> {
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
    // Only expose a latest-result download when the submitted identity matches
    // the existing participant's NIK, date of birth, phone, and email.
    const identity = await pool.query<{ participant_id: string }>(
      `SELECT participant_id
       FROM db_participants
       WHERE nik = $1 AND date_of_birth = $2::date
         AND phone = $3 AND LOWER(BTRIM(email)) = $4
       LIMIT 1`,
      [participant.nik, participant.date_of_birth.toISOString().slice(0, 10), participant.phone, normalizedEmail],
    );
    let latestPdfUrl: string | undefined;
    if (identity.rows[0]) {
      const latest = await pool.query<{ attempt_id: string; pdf_storage_key: string | null }>(
        `SELECT pt.attempt_id, r.pdf_storage_key
         FROM db_participant_test pt
         JOIN db_results r ON r.attempt_id = pt.attempt_id
         WHERE pt.participant_id = $1 AND r.scoring_status = 'COMPLETED'
         ORDER BY pt.attempt_number DESC
         LIMIT 1`,
        [identity.rows[0].participant_id],
      );
      const row = latest.rows[0];
      if (row) {
        try {
          if (await privatePdfExists(row.pdf_storage_key)) {
            const token = createResultAccessToken(identity.rows[0].participant_id, row.attempt_id);
            latestPdfUrl = `/api/public/latest-result/${encodeURIComponent(token)}`;
          }
        } catch (error) {
          console.error("Could not check the latest participant PDF in Tigris.", error);
        }
      }
    }
    return {
      valid: false,
      message: latestPdfUrl
        ? "Peserta sudah pernah mengikuti ujian. Unduh PDF hasil ujian terbaru melalui tautan yang tersedia."
        : "Data telah terdaftar atau ujian telah pernah diikuti. PDF hasil terbaru belum tersedia atau data identitas tidak cocok. Hubungi administrator.",
      whatsappUrl: process.env.ADMIN_WHATSAPP_URL,
      latestPdfUrl,
    };
  }
  return { valid: true };
}

export function parseParticipant(input: unknown): ParticipantInput {
  return participantSchema.parse(input);
}
