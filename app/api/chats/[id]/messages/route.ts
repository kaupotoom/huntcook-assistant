import { ApiError, handle, messageSchema, readBody } from "@/lib/api";
import { db } from "@/lib/db";
import { LIMITS } from "@/lib/defaults";
import { sendMessage, type RecipeData } from "@/lib/mock-ai";

type Context = { params: Promise<{ id: string }> };

function titleFrom(content: string): string {
  const line = content.replace(/\s+/g, " ");
  return line.length > LIMITS.title ? `${line.slice(0, LIMITS.title - 1)}…` : line;
}

export async function POST(request: Request, { params }: Context) {
  return handle(async () => {
    const { id } = await params;
    const { content, fileName } = await readBody(request, messageSchema);
    const chat = await db.chatSession.findUnique({
      where: { id },
      include: {
        systemPrompt: true,
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });
    if (!chat) throw new ApiError(404, "This chat no longer exists.");

    const askedAt = new Date();
    const recipes = (await db.recipe.findMany()) as unknown as RecipeData[];
    const answer = await sendMessage(
      content,
      chat.model,
      {
        temperature: chat.temperature,
        topP: chat.topP,
        systemPrompt: chat.systemPrompt?.content,
        fileName,
        lastRecipeSlug: chat.messages[0]?.recipeSlug,
      },
      recipes,
    );

    // Both messages are saved together, so a failed request leaves no
    // question without an answer and can simply be sent again.
    const [userMessage, assistantMessage, session] = await db.$transaction([
      db.message.create({
        data: { sessionId: id, role: "user", content, fileName, createdAt: askedAt },
      }),
      db.message.create({
        data: {
          sessionId: id,
          role: "assistant",
          content: answer.content,
          recipeSlug: answer.recipeSlug,
          createdAt: new Date(),
        },
      }),
      db.chatSession.update({
        where: { id },
        data: {
          updatedAt: new Date(),
          ...(chat.messages.length === 0 && { title: titleFrom(content) }),
        },
        select: { id: true, title: true, updatedAt: true },
      }),
    ]);
    return { userMessage, assistantMessage, session };
  }, 201);
}

/** Clears the messages but keeps the chat and its settings. */
export async function DELETE(_request: Request, { params }: Context) {
  return handle(async () => {
    const { id } = await params;
    const [, session] = await db.$transaction([
      db.message.deleteMany({ where: { sessionId: id } }),
      db.chatSession.update({
        where: { id },
        data: { title: "New chat" },
        select: { id: true, title: true, updatedAt: true },
      }),
    ]);
    return session;
  });
}
