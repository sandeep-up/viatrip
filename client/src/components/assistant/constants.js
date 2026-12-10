/** UI copy and limits for the trip-planner widget (not catalogue data). */

export const WELCOME_MESSAGE =
  "Namaste! 🙏 Planning a spiritual journey?\n\n" +
  "Whether you want to explore the sacred ghats of Varanasi, experience Ayodhya, discover the holy places of Uttar Pradesh, or embark on a larger pilgrimage, I can help you plan your journey.\n\n" +
  "Tell me what you have in mind, even if it's just a rough idea.";

export const STARTER_PROMPTS = [
  "Plan a spiritual trip for my family",
  "Help me explore Varanasi",
  "Recommend a pilgrimage package",
  "I have 3 days. Where should I go?",
  "Tell me about Ram Van Gaman",
];

/** How many recent turns are sent to the server (it enforces the same cap). */
export const MAX_HISTORY = 12;
/** How many messages are kept on screen in a long conversation. */
export const MAX_VISIBLE = 60;
export const DEFAULT_MAX_CHARS = 1000;

/** Routes where the floating planner would get in the way. */
export const HIDDEN_ROUTE_PREFIXES = [
  "/book/",
  "/booking/",
  "/login",
  "/register",
  "/forgot-password",
  "/verify",
  "/guide",
];

/** Tell the assistant which package/destination/hotel page the visitor is on. */
export function pageContextFromPath(pathname) {
  const m = pathname.match(/^\/(packages|destinations|hotels)\/([a-z0-9][a-z0-9-]*)\/?$/);
  if (!m) return undefined;
  const type = { packages: "package", destinations: "destination", hotels: "hotel" }[m[1]];
  return { type, slug: m[2] };
}
