import { ApiError, handle, promptSchema, promptUpdateSchema, readBody } from "@/lib/api";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(() => db.systemPrompt.findMany({ orderBy: { createdAt: "asc" } }));
}

export async function POST(request: Request) {
  return handle(
    async () => db.systemPrompt.create({ data: await readBody(request, promptSchema) }),
    201,
  );
}

export async function PUT(request: Request) {
  return handle(async () => {
    const { id, ...data } = await readBody(request, promptUpdateSchema);
    return db.systemPrompt.update({ where: { id }, data });
  });
}

export async function DELETE(request: Request) {
  return handle(async () => {
    const id = new URL(request.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Choose a prompt to delete.");
    await db.systemPrompt.delete({ where: { id } });
    return { ok: true };
  });
}
