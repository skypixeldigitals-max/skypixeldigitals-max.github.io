"use client";

import { useEffect, useRef, useState } from "react";
import type { Topic } from "@/lib/owner-sample";
import { dateLabel, newId, unread } from "@/lib/owner-stats";
import { PageHead, type ViewProps } from "./OwnerPortal";
import { Count, primary } from "./ui";

const TOPICS: [Topic, string, string][] = [
  ["management", "Leona Management", "Bookings, guests and your own stays"],
  ["finance", "Leona Finance", "Statements, payouts and fees"],
  ["maintenance", "Leona Maintenance", "Checks, repairs and approvals"],
];

/** One chat per part of Leona, so a repair never gets lost under a payout question. */
export function Messages({ data, role, update, draft }: ViewProps) {
  const [topic, setTopic] = useState<Topic>(draft?.topic ?? "management");
  const [text, setText] = useState(draft?.text ?? "");
  const end = useRef<HTMLDivElement>(null);
  const thread = data.messages.filter((m) => m.topic === topic);
  const fresh = unread(data, role, topic);
  const [, name, about] = TOPICS.find(([t]) => t === topic)!;

  // Opening a chat marks it as read; so does a message arriving while it is open.
  const marked = useRef("");
  useEffect(() => {
    const key = `${topic}:${thread.length}`;
    if (!fresh || marked.current === key) return;
    marked.current = key; // one try per new message, so a failed save can’t loop
    update((d) => ({ ...d, seen: { ...d.seen, [role]: { ...d.seen[role], [topic]: d.messages.filter((m) => m.topic === topic).length } } }));
  }, [fresh, topic, thread.length, role, update]);
  useEffect(() => { if (end.current) end.current.scrollTop = end.current.scrollHeight; }, [thread.length, topic]);

  const send = () => {
    const body = text.trim();
    if (!body) return;
    const clock = new Date();
    const at = `${data.today}T${String(clock.getHours()).padStart(2, "0")}:${String(clock.getMinutes()).padStart(2, "0")}`;
    update((d) => {
      const messages = [...d.messages, { id: newId(), topic, from: role, text: body, at }];
      return { ...d, messages, seen: { ...d.seen, [role]: { ...d.seen[role], [topic]: messages.filter((m) => m.topic === topic).length } } };
    });
    setText("");
  };

  return (
    <div>
      <PageHead title="Messages" />
      <div className="grid grid-cols-[18rem_minmax(0,1fr)] overflow-hidden rounded-lg border border-rule bg-white max-lg:grid-cols-1">
        <div role="group" aria-label="Chats" className="border-rule max-lg:grid max-lg:grid-cols-3 max-lg:border-b lg:border-r">
          {TOPICS.map(([t, label]) => {
            const last = data.messages.filter((m) => m.topic === t).at(-1);
            return (
              <button key={t} type="button" aria-pressed={t === topic} onClick={() => setTopic(t)} className={`w-full cursor-pointer px-4 py-4 text-left text-sm max-lg:min-h-14 max-lg:border-b-4 max-lg:px-2 max-lg:py-2 max-lg:text-center lg:border-b lg:border-l-4 lg:border-b-rule ${t === topic ? "border-forest bg-paper lg:border-l-forest" : "border-transparent hover:bg-paper lg:border-l-transparent"}`}>
                <span className="flex items-center justify-between gap-2 font-semibold max-lg:justify-center"><span><span className="max-lg:hidden">Leona </span>{label.slice(6)}</span><Count n={unread(data, role, t)} /></span>
                <span className="mt-1 block truncate text-muted max-lg:hidden">{last ? last.text : "No messages yet"}</span>
              </button>
            );
          })}
        </div>
        <section aria-label={name} className="flex h-[34rem] min-w-0 flex-col max-md:h-[calc(100svh-22rem)] max-md:min-h-80">
          <div className="border-b border-rule px-5 py-3">
            <h2 className="font-semibold">{role === "team" ? `${data.owner}, on ${name.slice(6)}` : name}</h2>
            <p className="text-sm text-muted">{about}</p>
          </div>
          <div ref={end} aria-live="polite" className="flex-1 space-y-4 overflow-y-auto p-5">
            {thread.map((m, i) => {
              const mine = m.from === role;
              const day = m.at.slice(0, 10);
              return (
                <div key={m.id}>
                  {(i === 0 || thread[i - 1].at.slice(0, 10) !== day) && <p className="mb-4 text-center text-xs text-muted">{day === data.today ? "Today" : dateLabel(day)}</p>}
                  <div className={`w-fit max-w-[80%] ${mine ? "ml-auto" : ""}`}>
                    <p className={`rounded-lg px-4 py-2.5 text-sm break-words whitespace-pre-wrap ${mine ? "bg-forest text-white" : "bg-[#eeece8]"}`}>{m.text}</p>
                    <p className={`mt-1 text-xs text-muted ${mine ? "text-right" : ""}`}>{mine ? "You" : m.from === "team" ? name : data.owner} · {m.at.slice(11)}</p>
                  </div>
                </div>
              );
            })}
            {!thread.length && <p className="text-sm text-muted">No messages here yet.</p>}
          </div>
          <form className="flex items-end gap-3 border-t border-rule p-4" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <textarea
              aria-label={`Message ${role === "team" ? data.owner : name}`}
              placeholder="Write a message"
              rows={1}
              value={text}
              maxLength={2000}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
              className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-md border border-[#b9b6af] px-3 py-2.5 text-base"
            />
            <button type="submit" disabled={!text.trim()} className={primary}>Send</button>
          </form>
        </section>
      </div>
    </div>
  );
}
