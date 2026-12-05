import { Readable } from "node:stream";
import { google } from "googleapis";

function createDriveClient() {
  const clientEmail = process.env.GOOGLE_DRIVE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!clientEmail || !privateKey) {
    throw new Error("Google Drive service-account credentials are not configured.");
  }
  const auth = new google.auth.GoogleAuth({
    credentials: { client_email: clientEmail, private_key: privateKey },
    scopes: ["https://www.googleapis.com/auth/drive.file"],
  });
  return google.drive({ version: "v3", auth });
}

export async function uploadPrivatePdf(
  pdf: Buffer,
  fileName: string,
): Promise<{ fileId: string }> {
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!folderId) throw new Error("GOOGLE_DRIVE_FOLDER_ID is not configured.");
  if (!pdf.length || !fileName.trim()) throw new Error("PDF data and filename are required.");

  const drive = createDriveClient();
  const response = await drive.files.create({
    requestBody: {
      name: fileName.replace(/[\\/:*?"<>|]/g, "_").slice(0, 180),
      mimeType: "application/pdf",
      parents: [folderId],
    },
    media: {
      mimeType: "application/pdf",
      body: Readable.from([pdf]),
    },
    fields: "id",
  });
  if (!response.data.id) throw new Error("Google Drive did not return a file ID.");
  return { fileId: response.data.id };
}

export async function downloadPrivatePdf(fileId: string): Promise<Buffer> {
  if (!fileId.trim()) throw new Error("A Google Drive file ID is required.");
  const drive = createDriveClient();
  const response = await drive.files.get(
    { fileId, alt: "media" },
    { responseType: "stream" },
  );
  const chunks: Buffer[] = [];
  for await (const chunk of response.data as Readable) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}
