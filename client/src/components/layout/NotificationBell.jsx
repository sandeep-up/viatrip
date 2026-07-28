import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineBell } from "react-icons/hi";

import { notificationsApi } from "../../services/resourceService";

/** "3m ago" / "2h ago" / "5d ago" — compact enough for a dropdown row. */
function timeAgo(date) {
  const secs = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

const TYPE_DOT = {
  "booking.confirmed": "bg-emerald-500",
  "booking.cancelled": "bg-rose-500",
  "refund.processed":  "bg-sky-500",
  "review.requested":  "bg-saffron-500",
};

/**
 * Notification bell for signed-in users.
 *
 * Polls only the unread COUNT on an interval and fetches the full list when the
 * panel is opened — a badge doesn't need 50 documents every minute.
 */
function NotificationBell({ light = false }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef(null);

  // Badge poll — cheap endpoint, every 60s.
  useEffect(() => {
    let cancelled = false;
    const poll = () =>
      notificationsApi
        .unreadCount()
        .then((d) => { if (!cancelled) setUnread(d?.unread ?? 0); })
        .catch(() => {}); // a failed poll is not worth surfacing

    poll();
    const id = setInterval(poll, 60_000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (!next) return;

    setLoading(true);
    try {
      const data = await notificationsApi.list();
      setItems(data?.items || []);
      setUnread(data?.unread ?? 0);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const markAll = async () => {
    // Optimistic: the panel is already open and the user expects it to clear.
    setItems((its) => its.map((i) => ({ ...i, read: true })));
    setUnread(0);
    try {
      await notificationsApi.markAllRead();
    } catch {
      /* the next poll will restore the true count */
    }
  };

  const openItem = async (n) => {
    setOpen(false);
    if (n.read) return;
    setUnread((u) => Math.max(0, u - 1));
    try {
      await notificationsApi.markRead(n._id);
    } catch {
      /* non-critical */
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread > 0 ? `Notifications (${unread} unread)` : "Notifications"}
        className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
          light
            ? "bg-cream-100 text-ink-900 hover:bg-cream-200"
            : "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20"
        }`}
      >
        <HiOutlineBell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-[0_25px_60px_-20px_rgba(89,42,12,0.4)]">
          <div className="flex items-center justify-between border-b border-cream-200 px-4 py-3">
            <p className="font-heading text-sm font-bold text-ink-900">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="text-[11px] font-semibold text-saffron-600 hover:text-saffron-700"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <p className="px-4 py-8 text-center text-sm text-ink-500">Loading…</p>
            ) : items.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-ink-500">
                Nothing yet. Booking updates will show up here.
              </p>
            ) : (
              <ul>
                {items.map((n) => (
                  <li key={n._id}>
                    <Link
                      to={n.link || "/dashboard"}
                      onClick={() => openItem(n)}
                      className={`flex gap-3 border-b border-cream-100 px-4 py-3 transition-colors hover:bg-cream-50 ${
                        n.read ? "" : "bg-saffron-500/[0.04]"
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          n.read ? "bg-cream-300" : TYPE_DOT[n.type] || "bg-saffron-500"
                        }`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-ink-900">{n.title}</span>
                        {n.body && (
                          <span className="mt-0.5 block text-xs text-ink-500">{n.body}</span>
                        )}
                        <span className="mt-1 block text-[10px] text-ink-500">
                          {timeAgo(n.createdAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
