"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, Itinerary, TripPreferences } from "@/lib/types";
import MessageBubble from "./MessageBubble";
import ItineraryView from "./ItineraryView";
import PreferencesPanel from "./PreferencesPanel";

export default function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [preferences, setPreferences] = useState<TripPreferences>({});
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/chat")
      .then((res) => res.json())
      .then((data) => {
        setMessages(data.messages ?? []);
        setPreferences(data.preferences ?? {});
        setItinerary(data.itinerary ?? null);
      })
      .catch(() => setError("Could not load your previous session."))
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, itinerary]);

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;

    setError(null);
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Something went wrong.");
      }

      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      setPreferences(data.preferences ?? {});
      setItinerary(data.itinerary ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-6">
      <PreferencesPanel preferences={preferences} />

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
        {!hydrated && (
          <p className="text-sm text-zinc-400">Loading your session…</p>
        )}
        {hydrated && messages.length === 0 && (
          <p className="text-sm text-zinc-400">
            Say hi and tell Atlas where you&apos;re thinking of traveling.
          </p>
        )}
        {messages.map((m, i) => (
          <MessageBubble key={i} message={m} />
        ))}
        {itinerary && <ItineraryView itinerary={itinerary} />}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-zinc-100 px-4 py-2.5 text-sm text-zinc-400 dark:bg-zinc-800">
              Atlas is thinking…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex items-end gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Tell Atlas about your trip…"
          rows={2}
          className="flex-1 resize-none rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
        />
        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          className="h-10 shrink-0 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
        >
          Send
        </button>
      </div>
    </div>
  );
}
