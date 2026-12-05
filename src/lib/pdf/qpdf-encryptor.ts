import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

async function resolveQpdfPath(): Promise<string> {
  const configuredPath = process.env.PDF_QPDF_PATH?.trim();
  if (configuredPath) {
    try {
      await access(configuredPath);
      return configuredPath;
    } catch {
      // A stale local path should not stop PDF creation when qpdf is on PATH.
    }
  }
  return "qpdf";
}

function runQpdf(args: string[]): Promise<void> {
  return resolveQpdfPath().then((qpdfPath) => new Promise((resolvePromise, reject) => {
    const child = spawn(
      /*turbopackIgnore: true*/ qpdfPath,
      args,
      {
        stdio: ["ignore", "ignore", "pipe"],
        windowsHide: true,
      },
    );
    let errorOutput = "";
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk: string) => {
      errorOutput = (errorOutput + chunk).slice(-2000);
    });
    child.once("error", () => reject(new Error("Unable to start qpdf.")));
    child.once("close", (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`qpdf failed with exit code ${code}: ${errorOutput.trim()}`));
    });
  }));
}

export async function encryptPdf(
  pdf: Buffer,
  userPassword: string,
): Promise<Buffer> {
  if (!pdf.length || !pdf.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
    throw new Error("Input is not a valid PDF.");
  }
  if (!userPassword) throw new Error("A PDF user password is required.");

  const configuredDir = process.env.PDF_STORAGE_TEMP_DIR || ".tmp/pdf";
  const tempRoot = resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    configuredDir,
  );
  await mkdir(tempRoot, { recursive: true, mode: 0o700 });
  const workingDir = await mkdtemp(join(tempRoot, "encrypt-"));
  const inputPath = join(workingDir, "report.pdf");
  const outputPath = join(workingDir, "report.encrypted.pdf");
  const ownerPassword = randomBytes(32).toString("base64url");

  try {
    await writeFile(inputPath, pdf, { mode: 0o600 });
    await runQpdf([
      "--encrypt",
      userPassword,
      ownerPassword,
      "256",
      "--",
      inputPath,
      outputPath,
    ]);
    const encryptedPdf = await readFile(outputPath);
    if (!encryptedPdf.length || !encryptedPdf.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
      throw new Error("qpdf did not produce a valid encrypted PDF.");
    }
    return encryptedPdf;
  } finally {
    await rm(workingDir, { recursive: true, force: true });
  }
}
