"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { api, errorText, type Prompt } from "@/lib/client";
import { LIMITS } from "@/lib/defaults";

type Draft = { id: string | null; name: string; content: string };

const FIELD =
  "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-base outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary";

export function PromptManager({
  open,
  onOpenChange,
  prompts,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prompts: Prompt[];
  /** Called after every change with the id of a deleted prompt, if there is one. */
  onChanged: (deletedId?: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>, deletedId?: string) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await onChanged(deletedId);
      setDraft(null);
      setConfirmId(null);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setDraft(null);
          setConfirmId(null);
          setError(null);
        }
      }}
      title="Manage prompts"
      description="A prompt sets what the assistant focuses on. Mention “shopping” or “safety” in the text to get that kind of answer."
    >
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      {draft ? (
        <form
          className="mt-4 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const { id, name, content } = draft;
            void run(() =>
              id
                ? api("/api/prompts", "PUT", { id, name, content })
                : api("/api/prompts", "POST", { name, content }),
            );
          }}
        >
          <label className="block text-sm font-medium">
            Name
            <input
              autoFocus
              required
              maxLength={LIMITS.promptName}
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              className={FIELD}
            />
          </label>
          <label className="block text-sm font-medium">
            Prompt text
            <textarea
              required
              rows={5}
              maxLength={LIMITS.promptContent}
              value={draft.content}
              onChange={(event) => setDraft({ ...draft, content: event.target.value })}
              className={FIELD}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Save prompt
            </Button>
          </div>
        </form>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {prompts.length === 0 && (
              <li className="py-4 text-sm text-muted-foreground">There are no prompts yet.</li>
            )}
            {prompts.map((prompt) => (
              <li key={prompt.id} className="flex items-start gap-1 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium wrap-anywhere">{prompt.name}</p>
                  <p className="line-clamp-2 text-sm text-muted-foreground wrap-anywhere">
                    {prompt.content}
                  </p>
                  {confirmId === prompt.id && (
                    <div className="mt-2 flex gap-2">
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          run(
                            () =>
                              api(`/api/prompts?id=${encodeURIComponent(prompt.id)}`, "DELETE"),
                            prompt.id,
                          )
                        }
                      >
                        Delete prompt
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => setConfirmId(null)}>
                        Keep
                      </Button>
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit prompt: ${prompt.name}`}
                  onClick={() =>
                    setDraft({ id: prompt.id, name: prompt.name, content: prompt.content })
                  }
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete prompt: ${prompt.name}`}
                  onClick={() => setConfirmId(prompt.id)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
          <Button
            className="mt-4"
            onClick={() => setDraft({ id: null, name: "", content: "" })}
          >
            <Plus /> Add prompt
          </Button>
        </>
      )}
    </Dialog>
  );
}
