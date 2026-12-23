import { ApiError, chatSettingsSchema, handle, readBody } from "@/lib/api";
import { db } from "@/lib/db";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  return handle(async () => {
    const { id } = await params;
    const chat = await db.chatSession.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    if (!chat) throw new ApiError(404, "This chat no longer exists.");
    return chat;
  });
}

/** Saves the model, system prompt and sliders of one chat. */
export async function PATCH(request: Request, { params }: Context) {
  return handle(async () => {
    const { id } = await params;
    const data = await readBody(request, chatSettingsSchema);
    return db.chatSession.update({ where: { id }, data });
  });
}

export async function DELETE(_request: Request, { params }: Context) {
  return handle(async () => {
    const { id } = await params;
    await db.chatSession.delete({ where: { id } });
    return { ok: true };
  });
}
