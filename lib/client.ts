export type ChatSummary = { id: string; title: string; updatedAt: string };

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  fileName: string | null;
  createdAt: string;
};

export type ChatSettings = {
  model: string;
  temperature: number;
  topP: number;
  systemPromptId: string | null;
};

export type Chat = ChatSummary & ChatSettings & { messages: ChatMessage[] };

export type Prompt = { id: string; name: string; content: string };

/** Calls the API and throws an Error whose message can be shown to the user. */
export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("No connection to the server. Check your internet and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error ?? "Something went wrong. Please try again.");
  }
  return data as T;
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function formatTime(value: string, withDate = false): string {
  const date = new Date(value);
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const sameDay = date.toDateString() === new Date().toDateString();
  if (sameDay) return withDate ? `Today ${time}` : time;
  return `${date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${time}`;
}
