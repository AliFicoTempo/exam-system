import { chromium } from "playwright-core";

export async function renderHtmlToPdf(html: string): Promise<Buffer> {
  if (!html.trim()) throw new Error("Cannot render an empty report.");

  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    if (executablePath) {
      browser = await chromium.launch({
        headless: true,
        executablePath,
        args: ["--no-sandbox", "--disable-dev-shm-usage"],
      });
    } else if (process.env.VERCEL === "1") {
      const serverlessChromium = (await import("@sparticuz/chromium")).default;
      browser = await chromium.launch({
        headless: true,
        executablePath: await serverlessChromium.executablePath(),
        args: serverlessChromium.args,
      });
    } else {
      browser = await chromium.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-dev-shm-usage"],
      });
    }
    const page = await browser.newPage({
      viewport: { width: 1240, height: 1754 },
      javaScriptEnabled: false,
    });
    await page.setContent(html, { waitUntil: "load", timeout: 30_000 });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
    });
    const output = Buffer.from(pdf);
    if (!output.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
      throw new Error("Chromium returned an invalid PDF document.");
    }
    return output;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown Chromium error.";
    throw new Error(`PDF rendering failed: ${detail}`, { cause: error });
  } finally {
    await browser?.close();
  }
}
