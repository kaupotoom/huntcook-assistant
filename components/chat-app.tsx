"use client";

import { Menu, Settings2, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Composer } from "@/components/composer";
import { MessageList } from "@/components/message-list";
import { PromptManager } from "@/components/prompt-manager";
import { Sidebar } from "@/components/sidebar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  api,
  errorText,
  type Chat,
  type ChatMessage,
  type ChatSettings,
  type ChatSummary,
  type Prompt,
} from "@/lib/client";
import { MODELS } from "@/lib/defaults";

const NO_PROMPT = "none";
const START_SETTINGS: ChatSettings = {
  model: "gpt-4",
  temperature: 0.7,
  topP: 0.9,
  systemPromptId: null,
};

type SendResult = {
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  session: ChatSummary;
};

/** Keeps the open chat in the address bar, so a reload returns to it. */
function rememberChat(id: string | null) {
  window.history.replaceState(null, "", id ? `/?chat=${id}` : "/");
}

function pickSettings(chat: Chat): ChatSettings {
  const { model, temperature, topP, systemPromptId } = chat;
  return { model, temperature, topP, systemPromptId };
}

export function ChatApp() {
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [settings, setSettings] = useState<ChatSettings>(START_SETTINGS);
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);

  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [chatLoading, setChatLoading] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toDelete, setToDelete] = useState<ChatSummary | null>(null);
  const [clearOpen, setClearOpen] = useState(false);

  // The chat on screen right now. Slow answers check it before they draw.
  const current = useRef<string | null>(null);

  const showChat = useCallback((chat: Chat | null) => {
    current.current = chat?.id ?? null;
    setActiveId(chat?.id ?? null);
    setMessages(chat?.messages ?? []);
    if (chat) setSettings(pickSettings(chat));
    rememberChat(chat?.id ?? null);
  }, []);

  const loadAll = useCallback(async () => {
    setState("loading");
    try {
      const [chatList, promptList] = await Promise.all([
        api<ChatSummary[]>("/api/chats"),
        api<Prompt[]>("/api/prompts"),
      ]);
      setChats(chatList);
      setPrompts(promptList);
      const wanted = new URLSearchParams(window.location.search).get("chat");
      if (wanted && chatList.some((chat) => chat.id === wanted)) {
        showChat(await api<Chat>(`/api/chats/${wanted}`));
      } else {
        showChat(null);
        setSettings({ ...START_SETTINGS, systemPromptId: promptList[0]?.id ?? null });
      }
      setError(null);
      setState("ready");
    } catch (caught) {
      setError(errorText(caught));
      setState("failed");
    }
  }, [showChat]);

  useEffect(() => {
    // The data lives on the server, so the first load has to happen here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAll();
  }, [loadAll]);

  // Chats started on another device show up when the person returns to the tab.
  useEffect(() => {
    if (state !== "ready") return;
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      api<ChatSummary[]>("/api/chats").then(setChats, () => {});
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [state]);

  async function openChat(id: string) {
    setMenuOpen(false);
    if (id === activeId) return;
    current.current = id;
    setActiveId(id);
    setMessages([]);
    setChatLoading(true);
    setError(null);
    try {
      const chat = await api<Chat>(`/api/chats/${id}`);
      if (current.current === id) showChat(chat);
    } catch (caught) {
      if (current.current !== id) return;
      setError(errorText(caught));
      showChat(null);
      api<ChatSummary[]>("/api/chats").then(setChats, () => {});
    } finally {
      if (current.current === id || current.current === null) setChatLoading(false);
    }
  }

  async function createChat(): Promise<Chat> {
    const chat = await api<Chat>("/api/chats", "POST", settings);
    setChats((list) => [chat, ...list]);
    showChat(chat);
    return chat;
  }

  async function newChat() {
    setMenuOpen(false);
    setError(null);
    try {
      await createChat();
      setText("");
      setFileName(null);
      setChatLoading(false);
    } catch (caught) {
      setError(errorText(caught));
    }
  }

  async function deleteChat(chat: ChatSummary) {
    setToDelete(null);
    setError(null);
    try {
      await api(`/api/chats/${chat.id}`, "DELETE");
      setChats((list) => list.filter((item) => item.id !== chat.id));
      if (current.current === chat.id) showChat(null);
    } catch (caught) {
      setError(errorText(caught));
    }
  }

  async function clearChat() {
    setClearOpen(false);
    const id = activeId;
    if (!id) return;
    try {
      const session = await api<ChatSummary>(`/api/chats/${id}/messages`, "DELETE");
      setChats((list) => list.map((chat) => (chat.id === id ? session : chat)));
      if (current.current === id) setMessages([]);
    } catch (caught) {
      setError(errorText(caught));
    }
  }

  async function saveSettings(change: Partial<ChatSettings>) {
    setSettings((previous) => ({ ...previous, ...change }));
    if (!activeId) return;
    try {
      await api(`/api/chats/${activeId}`, "PATCH", change);
    } catch (caught) {
      setError(errorText(caught));
    }
  }

  async function send(content = text) {
    const question = content.trim();
    if (sendingId) return;
    if (!question) {
      setError("Write a message first.");
      return;
    }
    setError(null);
    const attached = fileName;
    const pendingId = `pending-${Date.now()}`;
    try {
      const id = activeId ?? (await createChat()).id;
      setSendingId(id);
      setText("");
      setFileName(null);
      setMessages((list) => [
        ...list,
        {
          id: pendingId,
          role: "user",
          content: question,
          fileName: attached,
          createdAt: new Date().toISOString(),
        },
      ]);
      const result = await api<SendResult>(`/api/chats/${id}/messages`, "POST", {
        content: question,
        fileName: attached,
      });
      setChats((list) => [result.session, ...list.filter((chat) => chat.id !== id)]);
      if (current.current === id) {
        setMessages((list) => [
          ...list.filter(
            (message) =>
              ![pendingId, result.userMessage.id, result.assistantMessage.id].includes(message.id),
          ),
          result.userMessage,
          result.assistantMessage,
        ]);
      }
    } catch (caught) {
      // Give the text back, so nothing has to be typed again.
      setMessages((list) => list.filter((message) => message.id !== pendingId));
      setText((now) => now || question);
      setFileName((now) => now ?? attached);
      setError(errorText(caught));
    } finally {
      setSendingId(null);
    }
  }

  async function promptsChanged(deletedId?: string) {
    setPrompts(await api<Prompt[]>("/api/prompts"));
    if (deletedId && settings.systemPromptId === deletedId) {
      setSettings((previous) => ({ ...previous, systemPromptId: null }));
    }
  }

  if (state === "failed") {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="max-w-sm">
          <h1 className="text-xl font-semibold">Hunt&amp;Cook cannot load your chats</h1>
          <p role="alert" className="mt-2 text-muted-foreground">
            {error}
          </p>
          <Button className="mt-4" onClick={() => loadAll()}>
            Try again
          </Button>
        </div>
      </main>
    );
  }

  const sidebar = (
    <Sidebar
      chats={chats}
      activeId={activeId}
      onOpen={openChat}
      onDelete={setToDelete}
      onNew={newChat}
    />
  );

  return (
    <div className="flex min-h-0 flex-1">
      <aside className="hidden w-[260px] shrink-0 border-r border-border bg-card md:block">
        {sidebar}
      </aside>
      <Dialog open={menuOpen} onOpenChange={setMenuOpen} title="Chat History" side="left">
        {sidebar}
      </Dialog>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="shrink-0 border-b border-border bg-card px-4 md:flex md:h-14 md:items-center md:gap-2">
          <div className="flex h-14 min-w-0 flex-1 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="-ml-2 md:hidden"
              aria-label="Open chat history"
              onClick={() => setMenuOpen(true)}
            >
              <Menu />
            </Button>
            <h1 className="truncate font-semibold">Hunt&amp;Cook</h1>
            <span className="truncate text-sm text-muted-foreground">Simulated AI</span>
          </div>
          <div className="flex items-center gap-2 pb-3 md:pb-0">
            <Select
              label="LLM Model"
              value={settings.model}
              onValueChange={(model) => saveSettings({ model })}
              options={MODELS.map((model) => ({ value: model.id, label: model.label }))}
            />
            <Select
              label="System Prompt"
              value={settings.systemPromptId ?? NO_PROMPT}
              onValueChange={(id) =>
                saveSettings({ systemPromptId: id === NO_PROMPT ? null : id })
              }
              options={[
                { value: NO_PROMPT, label: "No prompt" },
                ...prompts.map((prompt) => ({ value: prompt.id, label: prompt.name })),
              ]}
            />
            <Button
              variant="secondary"
              className="px-3"
              aria-label="Manage Prompts"
              onClick={() => setPromptsOpen(true)}
            >
              <Settings2 />
              <span className="hidden xl:inline">Manage Prompts</span>
            </Button>
            <Button
              variant="secondary"
              className="px-3"
              aria-label="Advanced Settings"
              onClick={() => setSettingsOpen(true)}
            >
              <SlidersHorizontal />
              <span className="hidden xl:inline">Settings</span>
            </Button>
          </div>
        </header>

        <MessageList
          messages={messages}
          typing={sendingId !== null && sendingId === activeId}
          loading={state === "loading" || chatLoading}
          onExample={(example) => send(example)}
        />

        {error && (
          <div
            role="alert"
            className="flex shrink-0 items-center gap-2 border-t border-danger/30 bg-danger/5 py-1 pr-2 pl-4 text-sm text-danger"
          >
            <p className="flex-1">{error}</p>
            <button
              type="button"
              aria-label="Dismiss the error"
              onClick={() => setError(null)}
              className="flex size-9 cursor-pointer items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        <Composer
          text={text}
          onTextChange={setText}
          fileName={fileName}
          onFileChange={setFileName}
          onSend={() => send()}
          onClear={() => setClearOpen(true)}
          sending={sendingId !== null || state === "loading" || chatLoading}
          canClear={messages.length > 0 && sendingId === null}
        />
      </main>

      <PromptManager
        open={promptsOpen}
        onOpenChange={setPromptsOpen}
        prompts={prompts}
        onChanged={promptsChanged}
      />

      <Dialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        title="Advanced settings"
        description="Saved for this chat."
      >
        <div className="mt-4 space-y-5">
          <Slider
            label="Temperature"
            hint="Low gives a short answer. From 0.7 up, the answer adds a serving idea."
            value={settings.temperature}
            onChange={(temperature) => setSettings((s) => ({ ...s, temperature }))}
            onCommit={(temperature) => saveSettings({ temperature })}
          />
          <Slider
            label="Top-P"
            hint="Higher values list more alternative recipes."
            value={settings.topP}
            onChange={(topP) => setSettings((s) => ({ ...s, topP }))}
            onCommit={(topP) => saveSettings({ topP })}
          />
        </div>
      </Dialog>

      <Dialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Delete this chat?"
        description={`“${toDelete?.title ?? ""}” will be deleted on every device.`}
      >
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setToDelete(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => toDelete && deleteChat(toDelete)}>
            Delete chat
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title="Clear this chat?"
        description="All messages in this chat will be deleted. The settings stay."
      >
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setClearOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={clearChat}>
            Clear messages
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
