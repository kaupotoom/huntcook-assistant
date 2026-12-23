"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTime, type ChatSummary } from "@/lib/client";
import { cn } from "@/lib/utils";

export function Sidebar({
  chats,
  activeId,
  onOpen,
  onDelete,
  onNew,
}: {
  chats: ChatSummary[];
  activeId: string | null;
  onOpen: (id: string) => void;
  onDelete: (chat: ChatSummary) => void;
  onNew: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <h2 className="flex h-14 shrink-0 items-center px-4 font-semibold">Chat History</h2>
      <nav aria-label="Chat history" className="min-h-0 flex-1 overflow-y-auto px-2">
        {chats.length === 0 && (
          <p className="px-2 py-3 text-sm text-muted-foreground">
            Your chats will appear here.
          </p>
        )}
        <ul className="space-y-0.5">
          {chats.map((chat) => (
            <li key={chat.id} className="group relative">
              <button
                type="button"
                onClick={() => onOpen(chat.id)}
                aria-current={chat.id === activeId ? "page" : undefined}
                className={cn(
                  "w-full cursor-pointer rounded-lg py-2 pr-11 pl-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                  chat.id === activeId && "bg-muted",
                )}
              >
                <span className="block truncate text-sm font-medium">{chat.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {formatTime(chat.updatedAt, true)}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Delete chat: ${chat.title}`}
                onClick={() => onDelete(chat)}
                className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none group-hover:opacity-100 hover:text-danger focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="shrink-0 border-t border-border p-3">
        <Button className="w-full" onClick={onNew}>
          <Plus /> New Chat
        </Button>
      </div>
    </div>
  );
}
