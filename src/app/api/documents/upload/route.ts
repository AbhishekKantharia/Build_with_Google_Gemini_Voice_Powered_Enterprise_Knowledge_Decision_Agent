import { NextResponse } from "next/server";
import { requireMembership } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/audit/log";
import { extractTextFromFile, chunkText } from "@/lib/ingestion/extract";
import { embedText } from "@/lib/ai/embeddings";

export async function POST(req: Request) {
  try {
    const { user, membership } = await requireMembership();
    if (!["administrator", "supervisor"].includes(membership.role)) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const form = await req.formData();
    const file = form.get("file");
    const documentType = String(form.get("documentType") || "document");
    const department = String(form.get("department") || "");
    const language = String(form.get("language") || "en");
    const equipmentId = String(form.get("equipmentId") || "") || null;
    if (!(file instanceof File)) return NextResponse.json({ error: "FILE_REQUIRED" }, { status: 400 });

    const allowed = [".pdf", ".docx", ".txt", ".csv", ".md"];
    const lower = file.name.toLowerCase();
    if (!allowed.some((ext) => lower.endsWith(ext))) {
      return NextResponse.json({ error: "UNSUPPORTED_FILE_TYPE" }, { status: 400 });
    }

    const db = createAdminClient();
    const docId = crypto.randomUUID();
    const storagePath = `${membership.organization_id}/${docId}/${file.name}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    // Try storage upload (bucket must exist: "documents")
    const upload = await db.storage.from("documents").upload(storagePath, bytes, { contentType: file.type || "application/octet-stream", upsert: false });
    if (upload.error) {
      // Continue by storing metadata with failed status; env/bucket may be missing.
      await db.from("documents").insert({
        id: docId,
        organization_id: membership.organization_id,
        name: file.name,
        document_type: documentType,
        language,
        department: department || null,
        equipment_id: equipmentId,
        uploaded_by: user.id,
        storage_path: storagePath,
        source_filename: file.name,
        mime_type: file.type || null,
        status: "failed",
        error_message: `Storage upload failed: ${upload.error.message}`,
      });
      return NextResponse.json({ error: "STORAGE_UPLOAD_FAILED", detail: upload.error.message }, { status: 500 });
    }

    const { data: doc, error: docErr } = await db.from("documents").insert({
      id: docId,
      organization_id: membership.organization_id,
      name: file.name,
      document_type: documentType,
      language,
      department: department || null,
      equipment_id: equipmentId,
      uploaded_by: user.id,
      storage_path: storagePath,
      source_filename: file.name,
      mime_type: file.type || null,
      status: "processing",
    }).select("*").single();
    if (docErr) throw docErr;

    const extracted = await extractTextFromFile(file);
    const chunks = chunkText(extracted.text);
    if (chunks.length) {
      const rows = [] as Array<Record<string, unknown>>;
      for (let i = 0; i < chunks.length; i++) {
        const embedding = await embedText(chunks[i]);
        rows.push({
          organization_id: membership.organization_id,
          document_id: docId,
          chunk_index: i,
          content: chunks[i],
          section: null,
          page: null,
          embedding,
          metadata: { source: "upload", indexedAt: new Date().toISOString() },
        });
      }
      const { error: chunkErr } = await db.from("document_chunks").insert(rows);
      if (chunkErr) throw chunkErr;
      await db.from("documents").update({ status: "indexed", error_message: extracted.warnings.join("; ") || null }).eq("id", docId);
    } else {
      await db.from("documents").update({ status: extracted.warnings.length ? "failed" : "indexed", error_message: extracted.warnings.join("; ") || "No extractable text" }).eq("id", docId);
    }

    await writeAuditLog({
      organizationId: membership.organization_id,
      userId: user.id,
      action: "document.upload",
      resourceType: "document",
      resourceId: docId,
      status: "success",
      input: { name: file.name, documentType, department, language },
      output: { chunks: chunks.length, warnings: extracted.warnings },
    });

    return NextResponse.json({ ok: true, documentId: docId, chunks: chunks.length, warnings: extracted.warnings, document: doc });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNKNOWN_ERROR";
    const status = msg === "UNAUTHORIZED" ? 401 : msg.includes("FORBIDDEN") ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
