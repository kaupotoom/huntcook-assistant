"use client";

import { Paperclip, Send, X } from "lucide-react";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { LIMITS } from "@/lib/defaults";

export function Composer({
  text,
  onTextChange,
  fileName,
  onFileChange,
  onSend,
  onClear,
  sending,
  canClear,
}: {
  text: string;
  onTextChange: (text: string) => void;
  fileName: string | null;
  onFileChange: (name: string | null) => void;
  onSend: () => void;
  onClear: () => void;
  sending: boolean;
  canClear: boolean;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const element = area.current;
    if (!element) return;
    element.style.height = "auto";
    // scrollHeight leaves out the border. Without it a scrollbar would appear.
    const border = element.offsetHeight - element.clientHeight;
    element.style.height = `${Math.min(element.scrollHeight + border, 200)}px`;
  }, [text]);

  function onKeyDown(event: KeyboardEvent) {
    // On a phone keyboard Enter starts a new line. Sending uses the button.
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (event.key === "Enter" && !event.shiftKey && !touch && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onSend();
    }
  }

  const tooLong = text.trim().length > LIMITS.message;

  return (
    <form
      className="shrink-0 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <div className="mx-auto max-w-3xl">
        {fileName && (
          <div className="mb-2 flex w-fit max-w-full items-center gap-2 rounded-lg bg-muted py-1 pr-1 pl-3 text-sm">
            <Paperclip className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{fileName}</span>
            <button
              type="button"
              aria-label="Remove the attached file"
              onClick={() => onFileChange(null)}
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" />
            </button>
          </div>
        )}
        <textarea
          ref={area}
          rows={1}
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type your message..."
          aria-label="Message"
          className="block w-full resize-none rounded-lg border border-border bg-background px-3 py-2.5 text-base leading-6 outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
        />
        {tooLong && (
          <p className="mt-1 text-sm text-danger">
            {text.trim().length} of {LIMITS.message} characters. Shorten the message to send it.
          </p>
        )}
        <div className="mt-2 flex items-center gap-2">
          <input
            ref={file}
            type="file"
            className="hidden"
            aria-hidden
            tabIndex={-1}
            onChange={(event) => {
              const selected = event.target.files?.[0];
              if (selected) onFileChange(selected.name);
              event.target.value = "";
            }}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Attach File"
            title="Attach File (only the name is sent)"
            onClick={() => file.current?.click()}
          >
            <Paperclip />
          </Button>
          <div className="flex-1" />
          <Button variant="secondary" onClick={onClear} disabled={!canClear}>
            Clear Chat
          </Button>
          <Button type="submit" disabled={sending}>
            <Send /> Send
          </Button>
        </div>
      </div>
    </form>
  );
}
