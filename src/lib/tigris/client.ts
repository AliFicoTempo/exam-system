import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";

const DEFAULT_TIGRIS_ENDPOINT = "https://t3.storage.dev";

let s3Client: S3Client | null = null;

function getTigrisConfig() {
  const bucket = process.env.TIGRIS_BUCKET_NAME;
  const accessKeyId = process.env.TIGRIS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.TIGRIS_SECRET_ACCESS_KEY;
  const endpoint = process.env.TIGRIS_ENDPOINT || DEFAULT_TIGRIS_ENDPOINT;

  const missing = [
    !bucket && "TIGRIS_BUCKET_NAME",
    !accessKeyId && "TIGRIS_ACCESS_KEY_ID",
    !secretAccessKey && "TIGRIS_SECRET_ACCESS_KEY",
  ].filter(Boolean);

  if (missing.length > 0) {
    throw new Error(`Tigris configuration is incomplete. Missing: ${missing.join(", ")}.`);
  }

  return {
    bucket: bucket!,
    endpoint,
    accessKeyId: accessKeyId!,
    secretAccessKey: secretAccessKey!,
  };
}

function getTigrisClient(): S3Client {
  if (s3Client) return s3Client;

  const config = getTigrisConfig();
  s3Client = new S3Client({
    endpoint: config.endpoint,
    region: process.env.TIGRIS_REGION || "auto",
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    // Tigris supports virtual-hosted-style bucket addressing.
    forcePathStyle: false,
  });

  return s3Client;
}

function sanitizeFileName(fileName: string): string {
  const sanitized = fileName
    .trim()
    .replaceAll("\\\\", "-")
    .replace(/[/:*?"<>|\\s]+/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "")
    .replace(/-+/g, "-")
    .slice(0, 140);

  return sanitized || "assessment-report.pdf";
}

/**
 * Upload a PDF without document-level password protection to a private Tigris bucket.
 * The returned key is stored in db_results.pdf_storage_key.
 */
export async function uploadPrivatePdf(
  pdf: Buffer,
  fileName: string,
): Promise<{ storageKey: string }> {
  if (!Buffer.isBuffer(pdf) || pdf.length === 0) {
    throw new Error("PDF data is empty or invalid.");
  }
  if (!fileName.trim()) {
    throw new Error("A PDF filename is required.");
  }

  const config = getTigrisConfig();
  const storageKey = `reports/${randomUUID()}/${sanitizeFileName(fileName)}`;

  await getTigrisClient().send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: storageKey,
      Body: pdf,
      ContentLength: pdf.length,
      ContentType: "application/pdf",
      ContentDisposition: `attachment; filename="${sanitizeFileName(fileName)}"`,
    }),
  );

  return { storageKey };
}


/** Check whether a report object actually exists in Tigris. */
export async function privatePdfExists(storageKey: string | null | undefined): Promise<boolean> {
  if (!storageKey?.trim() || !storageKey.startsWith("reports/")) return false;
  const config = getTigrisConfig();
  try {
    await getTigrisClient().send(
      new HeadObjectCommand({ Bucket: config.bucket, Key: storageKey }),
    );
    return true;
  } catch (error) {
    const candidate = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (
      candidate.name === "NotFound" ||
      candidate.name === "NoSuchKey" ||
      candidate.$metadata?.httpStatusCode === 404
    ) {
      return false;
    }
    throw error;
  }
}

/**
 * Download a private PDF from Tigris as a Buffer.
 */
export async function downloadPrivatePdf(storageKey: string): Promise<Buffer> {
  if (!storageKey.trim()) {
    throw new Error("A Tigris object key is required.");
  }
  if (!storageKey.startsWith("reports/")) {
    throw new Error("The stored PDF key is not a valid Tigris report object key.");
  }

  const config = getTigrisConfig();
  const response = await getTigrisClient().send(
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: storageKey,
    }),
  );

  if (!response.Body) {
    throw new Error("Tigris returned an empty PDF object.");
  }

  return Buffer.from(await response.Body.transformToByteArray());
}

/**
 * Remove an obsolete Tigris report object after a replacement has been saved.
 */
export async function deletePrivatePdf(storageKey: string): Promise<void> {
  if (!storageKey.trim() || !storageKey.startsWith("reports/")) return;

  const config = getTigrisConfig();
  await getTigrisClient().send(
    new DeleteObjectCommand({
      Bucket: config.bucket,
      Key: storageKey,
    }),
  );
}
