import { createHash } from "node:crypto";
import { uploadPrivatePdf } from "@/lib/tigris/client";
import { encryptPdf } from "@/lib/pdf/qpdf-encryptor";
import { renderHtmlToPdf } from "@/lib/pdf/playwright-renderer";

export interface GeneratedReportPdf {
  storageKey: string;
  pdfHash: string;
}

export async function generateAndUploadReportPdf(input: {
  html: string;
  password: string;
  fileName: string;
}): Promise<GeneratedReportPdf> {
  const plainPdf = await renderHtmlToPdf(input.html);
  const encryptedPdf = await encryptPdf(plainPdf, input.password);
  const pdfHash = createHash("sha256").update(encryptedPdf).digest("hex");
  const { storageKey } = await uploadPrivatePdf(encryptedPdf, input.fileName);
  return { storageKey, pdfHash };
}
