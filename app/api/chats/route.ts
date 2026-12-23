import { chatSettingsSchema, handle, readBody } from "@/lib/api";
import { db } from "@/lib/db";
import { LIMITS } from "@/lib/defaults";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(() =>
    db.chatSession.findMany({
      orderBy: { updatedAt: "desc" },
      take: LIMITS.chats,
      select: { id: true, title: true, updatedAt: true },
    }),
  );
}

export async function POST(request: Request) {
  return handle(async () => {
    const data = await readBody(request, chatSettingsSchema);
    return db.chatSession.create({ data, include: { messages: true } });
  }, 201);
}
