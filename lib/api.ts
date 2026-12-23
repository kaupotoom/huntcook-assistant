import { z } from "zod";
import { Prisma } from "@/lib/generated/prisma/client";
import { LIMITS, MODEL_IDS } from "@/lib/defaults";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Runs a route handler and turns every failure into a readable JSON error. */
export async function handle(run: () => Promise<unknown>, status = 200) {
  try {
    return Response.json(await run(), { status });
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues[0].message }, { status: 400 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025" || error.code === "P2003") {
        return Response.json(
          { error: "This item no longer exists. It may have been deleted on another device." },
          { status: 404 },
        );
      }
      if (error.code === "P2002") {
        return Response.json(
          { error: "A prompt with this name already exists." },
          { status: 409 },
        );
      }
    }
    console.error(error);
    return Response.json(
      { error: "The database is not reachable right now. Please try again in a moment." },
      { status: 503 },
    );
  }
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "The request was not valid.");
  }
  return schema.parse(body);
}

const setting = z
  .number({ error: "Settings must be numbers between 0 and 1." })
  .min(0, "Settings must be between 0 and 1.")
  .max(1, "Settings must be between 0 and 1.");

export const chatSettingsSchema = z
  .object({
    model: z.enum(MODEL_IDS, { error: "Unknown model." }),
    temperature: setting,
    topP: setting,
    systemPromptId: z.string().nullable(),
  })
  .partial();

export const messageSchema = z.object({
  content: z
    .string({ error: "Write a message first." })
    .trim()
    .min(1, "Write a message first.")
    .max(LIMITS.message, `The message is too long. The limit is ${LIMITS.message} characters.`),
  fileName: z.string().max(LIMITS.fileName, "The file name is too long.").nullish(),
});

export const promptSchema = z.object({
  name: z
    .string({ error: "Give the prompt a name." })
    .trim()
    .min(1, "Give the prompt a name.")
    .max(LIMITS.promptName, `The name can have up to ${LIMITS.promptName} characters.`),
  content: z
    .string({ error: "Write the prompt text." })
    .trim()
    .min(1, "Write the prompt text.")
    .max(LIMITS.promptContent, `The prompt can have up to ${LIMITS.promptContent} characters.`),
});

export const promptUpdateSchema = promptSchema.extend({
  id: z.string({ error: "Choose a prompt to edit." }),
});
