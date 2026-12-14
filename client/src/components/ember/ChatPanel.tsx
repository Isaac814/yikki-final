import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import type { Profile } from "@shared/realtime";
import type { ChatMessage } from "@/hooks/useEmber";
import { cn } from "@/lib/utils";
import Like from "../../../../components/originkit/ui/like";
import { Avatar, TypingDots } from "./primitives";

const ICEBREAKERS = [
  "Coffee or tea? Be honest.",
  "What made you laugh today?",
  "Your perfect free weekend — go.",
];

function timeOf(ts: number) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChatThread({
  messages,
  peerTyping,
  peerName,
  className,
  onIcebreaker,
}: {
  messages: ChatMessage[];
  peerTyping: boolean;
  peerName: string;
  className?: string;
  onIcebreaker?: (text: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasConversation = messages.some(message => message.from !== "system");

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, peerTyping]);

  return (
    <div
      ref={scrollRef}
      className={cn("no-scrollbar flex-1 overflow-y-auto px-4 py-4", className)}
    >
      {!hasConversation && onIcebreaker ? (
        <div className="grid h-full place-items-center py-8 text-center">
          <div>
            <Avatar name={peerName} size="lg" className="mx-auto" />
            <p className="mt-4 text-[0.95rem] font-bold">
              You're matched with {peerName}.
            </p>
            <p className="mt-1 text-[0.78rem] text-ink-soft">
              Start with something better than "hey".
            </p>
            <div className="mx-auto mt-4 flex max-w-sm flex-wrap justify-center gap-1.5">
              {ICEBREAKERS.map(line => (
                <button
                  key={line}
                  type="button"
                  onClick={() => onIcebreaker(line)}
                  className="rounded-full border border-line bg-cream/60 px-3 py-2 text-[0.75rem] font-medium text-ink-soft transition-colors hover:border-peach hover:text-ink"
                >
                  {line}
                </button>
              ))}
            </div>
            {peerTyping && (
              <p className="mt-4 inline-flex items-center gap-2 text-[0.72rem] font-medium text-ember-deep">
                <TypingDots /> {peerName} is typing
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {messages.map(message => {
            if (message.from === "system") {
              return (
                <p
                  key={message.id}
                  className="mx-auto max-w-[16rem] text-center text-[0.7rem] leading-relaxed text-ink-soft/80"
                >
                  {message.text}
                </p>
              );
            }
            const mine = message.from === "self";
            return (
              <div
                key={message.id}
                className={cn(
                  "flex animate-in fade-in-0 slide-in-from-bottom-1 duration-200",
                  mine ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[82%] px-3.5 py-2.5 text-[0.88rem] leading-snug shadow-sm",
                    mine
                      ? "rounded-2xl rounded-br-md bg-ember text-[#FFF8F3]"
                      : "rounded-2xl rounded-bl-md bg-sand/80 text-ink"
                  )}
                >
                  {message.text}
                  <span
                    className={cn(
                      "ml-2 align-baseline text-[0.58rem] tabular-nums",
                      mine ? "text-[#FFF8F3]/60" : "text-ink-soft/60"
                    )}
                  >
                    {timeOf(message.at)}
                  </span>
                </div>
              </div>
            );
          })}

          {peerTyping && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md bg-sand/60 px-3.5 py-2.5 text-ink-soft">
                <TypingDots />
                <span className="text-[0.7rem] font-medium">
                  {peerName} is typing
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function Composer({
  onSend,
  onTyping,
  disabled,
  placeholder,
  className,
}: {
  onSend: (text: string) => void;
  onTyping: (typing: boolean) => void;
  disabled?: boolean;
  placeholder: string;
  className?: string;
}) {
  const [value, setValue] = useState("");
  const typingTimer = useRef<number | null>(null);
  const typingRef = useRef(false);

  useEffect(() => {
    return () => {
      if (typingTimer.current) window.clearTimeout(typingTimer.current);
    };
  }, []);

  const signalTyping = (typing: boolean) => {
    if (typingRef.current === typing) return;
    typingRef.current = typing;
    onTyping(typing);
  };

  const handleChange = (next: string) => {
    setValue(next);
    signalTyping(next.trim().length > 0);
    if (typingTimer.current) window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => signalTyping(false), 1600);
  };

  const submit = () => {
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue("");
    signalTyping(false);
  };

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        submit();
      }}
      className={cn(
        "flex items-center gap-2 border-t border-line-soft p-3",
        className
      )}
    >
      <input
        value={value}
        onChange={e => handleChange(e.target.value.slice(0, 500))}
        placeholder={placeholder}
        disabled={disabled}
        aria-label="Message"
        className="h-11 min-w-0 flex-1 rounded-full border border-line bg-cream/60 px-4 text-[0.88rem] text-ink placeholder:text-ink-soft/60 outline-none transition focus:border-ember/60 focus:bg-paper focus:ring-4 focus:ring-ember/10 disabled:opacity-50"
      />
      <Like
        label="Send a heart"
        count={0}
        icon="heart"
        liked={false}
        showCount={false}
        fill="#FFF8F3"
        textColor="#4B3940"
        accent="#B5234B"
        lineColor="#E8DED4"
        scale={78}
        disabled={disabled}
        onLikeChange={liked => {
          if (liked && !disabled) onSend("❤️");
        }}
        style={{ width: "auto", height: 44, flex: "none", background: "transparent" }}
      />
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        aria-label="Send message"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-ember text-[#FFF8F3] shadow-glow transition-all duration-200 hover:bg-[#A91D41] active:translate-y-px disabled:bg-line disabled:text-ink-soft/60 disabled:shadow-none"
      >
        <Send className="size-[1.05rem]" />
      </button>
    </form>
  );
}

export function ChatPanel({
  peer,
  messages,
  peerTyping,
  onSend,
  onTyping,
  disabled,
  className,
}: {
  peer: Profile | null;
  messages: ChatMessage[];
  peerTyping: boolean;
  onSend: (text: string) => void;
  onTyping: (typing: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <aside
      className={cn(
        "flex w-full shrink-0 flex-col overflow-hidden rounded-[1.75rem] border border-line bg-paper shadow-soft",
        className
      )}
    >
      <header className="flex items-center gap-2.5 border-b border-line-soft px-4 py-3.5">
        <MessageCircle className="size-4 text-ember" />
        <span className="text-[0.82rem] font-bold">Chat</span>
        <span className="ml-auto flex items-center gap-1.5 text-[0.72rem] font-medium text-ink-soft">
          {peerTyping ? (
            <span className="inline-flex items-center gap-1.5 text-ember-deep">
              <TypingDots className="scale-90" /> typing
            </span>
          ) : (
            <>
              <span className="size-1.5 rounded-full bg-sage" />
              {peer?.name ?? "stranger"}
            </>
          )}
        </span>
      </header>

      <ChatThread
        messages={messages}
        peerTyping={false}
        peerName={peer?.name ?? "They"}
      />

      <div className="border-t border-line-soft px-3 pt-3">
        <p className="px-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-ink-soft/70">
          Break the ice
        </p>
        <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {ICEBREAKERS.map(line => (
            <button
              key={line}
              type="button"
              onClick={() => onSend(line)}
              disabled={disabled}
              className="shrink-0 rounded-full border border-line bg-cream/60 px-3 py-1.5 text-left text-[0.7rem] font-medium text-ink-soft transition-colors hover:border-peach hover:text-ink disabled:opacity-40"
            >
              {line.length > 34 ? `${line.slice(0, 32)}…` : line}
            </button>
          ))}
        </div>
      </div>

      <Composer
        onSend={onSend}
        onTyping={onTyping}
        disabled={disabled}
        placeholder={`Message ${peer?.name ?? "them"}…`}
      />
    </aside>
  );
}
