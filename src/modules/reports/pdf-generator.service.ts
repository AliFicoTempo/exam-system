import { createHash } from "node:crypto";
import { uploadPrivatePdf } from "@/lib/tigris/client";
import { renderHtmlToPdf } from "@/lib/pdf/playwright-renderer";

export interface GeneratedReportPdf {
  storageKey: string;
  pdfHash: string;
}

export async function generateAndUploadReportPdf(input: {
  html: string;
  fileName: string;
}): Promise<GeneratedReportPdf> {
  const pdf = await renderHtmlToPdf(input.html);
  const pdfHash = createHash("sha256").update(pdf).digest("hex");
  const { storageKey } = await uploadPrivatePdf(pdf, input.fileName);
  return { storageKey, pdfHash };
}
