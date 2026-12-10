import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { HiOutlineSparkles, HiX } from "react-icons/hi";

import { assistantApi } from "../../services/assistantService";
import { useAuth } from "../../context/AuthContext";
import {
  DEFAULT_MAX_CHARS,
  HIDDEN_ROUTE_PREFIXES,
  MAX_HISTORY,
  MAX_VISIBLE,
  WELCOME_MESSAGE,
  pageContextFromPath,
} from "./constants";

// The panel (and everything it renders) is only downloaded when a visitor
// opens the planner, so the public site's first paint is unaffected.
const ChatPanel = lazy(() => import("./ChatPanel"));

let nextId = 1;
const uid = () => `m${nextId++}`;
const welcome = () => ({ id: uid(), role: "assistant", content: WELCOME_MESSAGE, welcome: true });

function friendlyError(err) {
  const status = err?.response?.status;
  const data = err?.response?.data;
  if (data?.message && status && status < 500) return { message: data.message, code: data.code, status };
  if (data?.message && (status === 503 || status === 504)) return { message: data.message, code: data.code, status };
  if (err?.code === "ECONNABORTED") return { message: "That took longer than expected. Please try again.", status: 504 };
  return { message: "I couldn't reach the trip planner just now. Please check your connection and try again.", status };
}

/**
 * Floating ViaTrip trip planner. Mounted once in MainLayout; it stays mounted
 * while the visitor navigates, so the conversation survives page changes. It
 * is never persisted — a refresh starts a fresh chat.
 */
function AssistantWidget() {
  const { pathname } = useLocation();
  const { user } = useAuth();

  const [enabled, setEnabled] = useState(false);
  const [maxChars, setMaxChars] = useState(DEFAULT_MAX_CHARS);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => [welcome()]);
  const [pending, setPending] = useState(false);
  const abortRef = useRef(null);
  const launcherRef = useRef(null);
  // Latest messages, readable synchronously from callbacks (retry trims the
  // list and sends in the same tick).
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const hidden = HIDDEN_ROUTE_PREFIXES.some((p) => pathname.startsWith(p));

  // Ask the server whether the planner is switched on. Any failure → stay hidden.
  useEffect(() => {
    let cancelled = false;
    assistantApi
      .status()
      .then((s) => {
        if (cancelled) return;
        setEnabled(Boolean(s?.enabled));
        if (s?.maxMessageChars) setMaxChars(s.maxMessageChars);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  const close = useCallback(() => {
    setOpen(false);
    // Return focus to the launcher for keyboard users.
    requestAnimationFrame(() => launcherRef.current?.focus());
  }, []);

  const send = useCallback(
    async (text) => {
      const content = text.trim().slice(0, maxChars);
      if (!content || pending) return;

      const userMsg = { id: uid(), role: "user", content };
      const convo = [...messagesRef.current.filter((m) => !m.error), userMsg];
      setMessages((prev) => [...prev, userMsg].slice(-MAX_VISIBLE));
      setPending(true);

      // History for the server: real turns only (no welcome/error bubbles),
      // the most recent MAX_HISTORY, starting on a user turn.
      let history = convo
        .filter((m) => !m.welcome && !m.error)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }))
        .slice(-MAX_HISTORY);
      while (history.length && history[0].role !== "user") history = history.slice(1);

      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const data = await assistantApi.chat(
          { messages: history, page: pageContextFromPath(pathname) },
          { signal: controller.signal }
        );
        setMessages((prev) =>
          [
            ...prev,
            {
              id: uid(),
              role: "assistant",
              content: data?.reply || "",
              packages: data?.packages || [],
              hotels: data?.hotels || [],
              itinerary: data?.itinerary || null,
              suggestions: data?.suggestions || [],
            },
          ].slice(-MAX_VISIBLE)
        );
      } catch (err) {
        if (controller.signal.aborted) return;
        const e = friendlyError(err);
        setMessages((prev) =>
          [...prev, { id: uid(), role: "assistant", error: true, content: e.message, code: e.code, retryText: content }].slice(-MAX_VISIBLE)
        );
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setPending(false);
      }
    },
    [maxChars, pathname, pending]
  );

  const retry = useCallback(
    (msg) => {
      // Drop the failed exchange (the user turn + error bubble) and resend.
      const prev = messagesRef.current;
      const i = prev.findIndex((m) => m.id === msg.id);
      const trimmed = i > 0 ? prev.slice(0, i - 1) : prev;
      messagesRef.current = trimmed;
      setMessages(trimmed);
      send(msg.retryText);
    },
    [send]
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setPending(false);
    setMessages([welcome()]);
  }, []);

  if (!enabled || hidden) return null;

  return (
    <>
      <AnimatePresence>
        {open && (
          <Suspense fallback={null}>
            <ChatPanel
              messages={messages}
              pending={pending}
              maxChars={maxChars}
              isSignedIn={Boolean(user)}
              onSend={send}
              onRetry={retry}
              onReset={reset}
              onClose={close}
            />
          </Suspense>
        )}
      </AnimatePresence>

      <motion.button
        ref={launcherRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-label={open ? "Close the ViaTrip trip planner" : "Open the ViaTrip trip planner"}
        aria-expanded={open}
        aria-haspopup="dialog"
        initial={{ opacity: 0, y: 20, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed bottom-5 right-5 z-[60] items-center gap-2 rounded-full bg-saffron-500 py-3.5 pl-4 pr-5 font-semibold text-white shadow-[0_18px_40px_-12px_rgba(231,120,23,0.7)] ring-4 ring-white/70 transition-colors hover:bg-saffron-600 focus:outline-none focus-visible:ring-gold-300 sm:bottom-6 sm:right-6 ${open ? "hidden sm:inline-flex" : "inline-flex"}`}
      >
        {open ? <HiX className="h-6 w-6" aria-hidden /> : <HiOutlineSparkles className="h-6 w-6" aria-hidden />}
        <span className="text-sm tracking-wide">{open ? "Close" : "Plan my yatra"}</span>
      </motion.button>
    </>
  );
}

export default AssistantWidget;
