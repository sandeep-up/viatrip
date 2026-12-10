import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { HiOutlinePaperAirplane, HiOutlineRefresh, HiX } from "react-icons/hi";

import { useSite } from "../../context/SiteContext";
import MessageBubble from "./MessageBubble";
import { STARTER_PROMPTS } from "./constants";

/**
 * The expandable chat surface: full-screen sheet on phones, floating card on
 * larger screens. Purely presentational — state lives in AssistantWidget.
 */
function ChatPanel({ messages, pending, maxChars, isSignedIn, onSend, onRetry, onReset, onClose }) {
  const { contact } = useSite();
  const [draft, setDraft] = useState("");
  const listRef = useRef(null);
  const inputRef = useRef(null);

  // Focus the input on open; Esc closes.
  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages.length, pending]);

  // Auto-grow the textarea up to ~4 lines.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [draft]);

  const submit = (text = draft) => {
    if (!text.trim() || pending) return;
    onSend(text);
    setDraft("");
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  // On phones the panel covers the page, so following a card link closes it.
  const onNavigate = () => {
    if (window.matchMedia("(max-width: 639px)").matches) onClose();
  };

  const onlyWelcome = messages.length === 1 && messages[0].welcome;
  const last = messages[messages.length - 1];
  const followUps = !pending && last?.role === "assistant" && !last.error ? last.suggestions || [] : [];
  const remaining = maxChars - draft.length;

  return (
    <motion.section
      role="dialog"
      aria-modal="false"
      aria-label="ViaTrip trip planner"
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24, scale: 0.98 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-cream-50 sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[min(680px,calc(100dvh-8rem))] sm:w-[400px] sm:rounded-3xl sm:shadow-[0_30px_80px_-20px_rgba(38,22,10,0.45)] sm:ring-1 sm:ring-ink-900/10"
    >
      {/* Header */}
      <header className="flex items-center gap-3 bg-ink-900 px-4 py-3 text-white">
        <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-gradient-to-br from-saffron-400 to-gold-400 font-heading text-lg font-bold text-ink-900" aria-hidden>
          ॐ
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-base font-bold leading-tight text-white">Yatra Guide</h2>
          <p className="truncate text-xs text-cream-200/80">ViaTrip spiritual trip planner</p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="rounded-full p-2 text-cream-100/80 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-300"
          aria-label="Start a new chat"
          title="New chat"
        >
          <HiOutlineRefresh className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-2 text-cream-100/80 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-300"
          aria-label="Close the trip planner"
        >
          <HiX className="h-5 w-5" aria-hidden />
        </button>
      </header>

      {/* Conversation */}
      <div
        ref={listRef}
        className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5"
        aria-live="polite"
        aria-busy={pending}
      >
        {messages.map((m) => (
          <MessageBubble
            key={m.id}
            message={m}
            isSignedIn={isSignedIn}
            contact={contact}
            onRetry={onRetry}
            onNavigate={onNavigate}
          />
        ))}

        {onlyWelcome && (
          <div className="flex flex-wrap gap-2 pt-1" aria-label="Suggested questions">
            {STARTER_PROMPTS.map((p) => (
              <PromptChip key={p} onClick={() => submit(p)}>
                {p}
              </PromptChip>
            ))}
          </div>
        )}

        {pending && <TypingIndicator />}

        {followUps.length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label="Suggested replies">
            {followUps.map((s) => (
              <PromptChip key={s} onClick={() => submit(s)}>
                {s}
              </PromptChip>
            ))}
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        className="border-t border-cream-200 bg-white px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex items-end gap-2 rounded-2xl bg-cream-50 px-3 py-2 ring-1 ring-ink-900/10 focus-within:ring-2 focus-within:ring-saffron-400">
          <label htmlFor="viatrip-assistant-input" className="sr-only">
            Describe the trip you have in mind
          </label>
          <textarea
            id="viatrip-assistant-input"
            ref={inputRef}
            rows={1}
            value={draft}
            maxLength={maxChars}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="e.g. Ayodhya & Varanasi in 4 days with my parents"
            className="max-h-[120px] flex-1 resize-none bg-transparent py-1.5 text-sm text-ink-900 placeholder:text-ink-500/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={pending || !draft.trim()}
            aria-label="Send message"
            className="mb-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-full bg-saffron-500 text-white transition hover:bg-saffron-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <HiOutlinePaperAirplane className="h-4 w-4 rotate-90" aria-hidden />
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-ink-500/70">
          <span>
            AI suggestions — please confirm details on the package page.{" "}
            <Link to="/policies/privacy" onClick={onNavigate} className="underline hover:text-saffron-600">
              Privacy
            </Link>
          </span>
          {remaining < 150 && <span aria-live="polite">{remaining} left</span>}
        </div>
      </form>
    </motion.section>
  );
}

function PromptChip({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-saffron-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-saffron-700 transition hover:border-saffron-400 hover:bg-saffron-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400"
    >
      {children}
    </button>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 text-xs text-ink-500" role="status">
      <span className="inline-flex gap-1 rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-sm ring-1 ring-ink-900/5">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-saffron-400"
            animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
            transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </span>
      <span>Planning your yatra…</span>
    </div>
  );
}

export default ChatPanel;
