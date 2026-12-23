"use client";

import { Paperclip } from "lucide-react";
import { useEffect, useRef } from "react";
import Markdown from "react-markdown";
import { formatTime, type ChatMessage } from "@/lib/client";
import { cn } from "@/lib/utils";

const EXAMPLES = [
  "Moose stew for 6 people",
  "Wild duck in under 45 minutes",
  "What is a safe temperature for wild boar?",
];

function Bubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <li
      data-role={message.role}
      className={cn("flex scroll-mt-4 flex-col", isUser ? "items-end" : "items-start")}
    >
      <div
        className={cn(
          "max-w-[88%] rounded-xl px-4 py-2.5 text-[15px] leading-relaxed wrap-anywhere md:max-w-[75%]",
          isUser ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
        )}
      >
        {message.fileName && (
          <p className="mb-1 flex items-center gap-1.5 text-sm">
            <Paperclip className="size-3.5 shrink-0" /> {message.fileName}
          </p>
        )}
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="answer">
            <Markdown>{message.content}</Markdown>
          </div>
        )}
      </div>
      <time dateTime={message.createdAt} className="mt-1 px-1 text-xs text-muted-foreground">
        {formatTime(message.createdAt)}
      </time>
    </li>
  );
}

export function MessageList({
  messages,
  typing,
  loading,
  onExample,
}: {
  messages: ChatMessage[];
  typing: boolean;
  loading: boolean;
  onExample: (text: string) => void;
}) {
  const list = useRef<HTMLUListElement>(null);

  // Put the latest question at the top, so a long answer is read from its start.
  useEffect(() => {
    const questions = list.current?.querySelectorAll("[data-role=user]");
    questions?.item(questions.length - 1)?.scrollIntoView({ block: "start" });
  }, [messages, typing]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (messages.length === 0 && !typing) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4">
        <div className="m-auto w-full max-w-md py-8">
          <h2 className="text-2xl font-semibold text-balance">What game meat do you have?</h2>
          <p className="mt-2 text-muted-foreground">
            Ask for a recipe, a shopping list or a safe cooking temperature.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            This is a public demo. Everyone with the link sees and can delete the same chats, so do
            not write personal information here.
          </p>
          <ul className="mt-5 space-y-2">
            {EXAMPLES.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  onClick={() => onExample(example)}
                  className="min-h-11 w-full cursor-pointer rounded-lg border border-border bg-card px-4 py-2 text-left text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4">
      <ul ref={list} className="mx-auto max-w-3xl space-y-4 py-6" aria-live="polite">
        {messages.map((message) => (
          <Bubble key={message.id} message={message} />
        ))}
        {typing && (
          <li className="w-fit rounded-xl bg-muted px-4 py-2.5 text-[15px] text-muted-foreground">
            <span className="motion-safe:animate-pulse">Typing…</span>
          </li>
        )}
      </ul>
    </div>
  );
}
