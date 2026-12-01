import { z } from "zod";
import { registerTool, admin } from "@/lib/tools/registry";
import { embedText } from "@/lib/ai/embeddings";

export const searchKnowledgeTool = registerTool({
  name: "search_knowledge",
  description: "Search authorized enterprise knowledge using hybrid retrieval.",
  roles: ["operator", "maintenance_engineer", "supervisor", "administrator"],
  requiresConfirmation: false,
  input: z.object({
    query: z.string().min(1),
    equipmentId: z.string().uuid().optional(),
    department: z.string().optional(),
    documentType: z.string().optional(),
    limit: z.number().int().min(1).max(20).default(8),
  }),
  async execute(input, ctx) {
    const embedding = await embedText(input.query).catch(() => null);
    const db = admin();
    const { data, error } = await db.rpc("search_document_chunks", {
      p_org_id: ctx.organizationId,
      p_query: input.query,
      p_embedding: embedding,
      p_equipment_id: input.equipmentId ?? null,
      p_department: input.department ?? null,
      p_document_type: input.documentType ?? null,
      p_limit: input.limit,
    });
    if (error) throw error;
    return {
      results: (data ?? []).map((r: Record<string, unknown>) => ({
        chunkId: r.chunk_id,
        documentId: r.document_id,
        documentName: r.document_name,
        section: r.section,
        page: r.page,
        content: r.content,
        score: r.score,
      })),
    };
  },
});
