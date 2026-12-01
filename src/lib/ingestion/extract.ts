export type ExtractResult = { text: string; warnings: string[] };

export async function extractTextFromFile(file: File): Promise<ExtractResult> {
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  const warnings: string[] = [];

  if (type.includes("text/plain") || name.endsWith(".txt") || name.endsWith(".md") || type.includes("markdown")) {
    return { text: await file.text(), warnings };
  }
  if (type.includes("text/csv") || name.endsWith(".csv")) {
    return { text: await file.text(), warnings };
  }
  if (type.includes("pdf") || name.endsWith(".pdf")) {
    warnings.push("PDF parsing requires a parser dependency/server runtime configuration; stored without extracted text in this scaffold.");
    return { text: "", warnings };
  }
  if (name.endsWith(".docx") || type.includes("wordprocessingml")) {
    warnings.push("DOCX parsing requires a parser dependency; stored without extracted text in this scaffold.");
    return { text: "", warnings };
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
