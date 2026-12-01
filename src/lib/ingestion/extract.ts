export type ExtractResult = { text: string; warnings: string[] };

async function extractPdf(buffer: Buffer): Promise<string> {
  // pdf-parse v2 exports PDFParse class
  const mod = await import("pdf-parse");
  const PDFParse = (mod as unknown as { PDFParse: new (opts: { data: Uint8Array }) => { getText: () => Promise<{ text: string }>; destroy?: () => Promise<void> } }).PDFParse;
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    return result.text || "";
  } finally {
    await parser.destroy?.();
  }
}

async function extractDocx(buffer: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value || "";
}

export async function extractTextFromFile(file: File): Promise<ExtractResult> {
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  const warnings: string[] = [];
  const buffer = Buffer.from(await file.arrayBuffer());

  if (type.includes("text/plain") || name.endsWith(".txt") || name.endsWith(".md") || type.includes("markdown")) {
    return { text: buffer.toString("utf-8"), warnings };
  }
  if (type.includes("text/csv") || name.endsWith(".csv")) {
    return { text: buffer.toString("utf-8"), warnings };
  }
  if (type.includes("pdf") || name.endsWith(".pdf")) {
    try {
      const text = await extractPdf(buffer);
      if (!text.trim()) warnings.push("PDF parsed but no extractable text found.");
      return { text, warnings };
    } catch (e) {
      warnings.push(`PDF extraction failed: ${e instanceof Error ? e.message : "unknown error"}`);
      return { text: "", warnings };
    }
  }
  if (name.endsWith(".docx") || type.includes("wordprocessingml")) {
    try {
      const text = await extractDocx(buffer);
      if (!text.trim()) warnings.push("DOCX parsed but no extractable text found.");
      return { text, warnings };
    } catch (e) {
      warnings.push(`DOCX extraction failed: ${e instanceof Error ? e.message : "unknown error"}`);
      return { text: "", warnings };
    }
  }
  warnings.push(`Unsupported file type for extraction: ${file.type || name}`);
  return { text: "", warnings };
}

export function chunkText(text: string, maxChars = 1200, overlap = 150): string[] {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (!clean) return [];
  const chunks: string[] = [];
  let i = 0;
  while (i < clean.length) {
    const end = Math.min(clean.length, i + maxChars);
    let slice = clean.slice(i, end);
    if (end < clean.length) {
      const lastBreak = Math.max(slice.lastIndexOf("\n\n"), slice.lastIndexOf(". "), slice.lastIndexOf("\n"));
      if (lastBreak > Math.floor(maxChars * 0.6)) slice = slice.slice(0, lastBreak + 1);
    }
    const trimmed = slice.trim();
    if (trimmed) chunks.push(trimmed);
    if (end >= clean.length) break;
    i += Math.max(1, slice.length - overlap);
  }
  return chunks;
}
