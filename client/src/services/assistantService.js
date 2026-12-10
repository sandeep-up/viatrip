import api from "./api.js";

const unwrap = (res) => res.data?.data;

/**
 * AI trip planner. The server holds no chat history: each call sends the
 * recent conversation. Replies can take a while (the model may look up
 * several packages), so the chat call gets a longer timeout than the
 * site-wide default — set per request, not globally.
 */
export const assistantApi = {
  status: () => api.get("/assistant/status").then(unwrap),
  chat: ({ messages, page }, { signal } = {}) =>
    api.post("/assistant/chat", { messages, ...(page && { page }) }, { timeout: 60_000, signal }).then(unwrap),
};
