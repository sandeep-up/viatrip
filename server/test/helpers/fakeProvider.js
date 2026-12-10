/**
 * Scripted stand-in for the AI provider. Each entry in `script` is either a
 * function (receives the request, returns a response) or a response object.
 */
export function fakeProvider(script) {
  const calls = [];
  let i = 0;
  return {
    name: "fake",
    calls,
    async createMessage(req) {
      calls.push(structuredClone(req));
      const step = script[Math.min(i++, script.length - 1)];
      const res = typeof step === "function" ? await step(req) : step;
      if (res instanceof Error) throw res;
      return { content: [], toolCalls: [], text: "", ...res };
    },
    classifyError: (err) => err.kind || "unknown",
    assistantMessage: (r) => ({ role: "assistant", content: r.content.length ? r.content : [{ type: "text", text: "(tools)" }] }),
    toolResultMessage: (results, note) => ({ role: "user", content: [...results.map((r) => ({ type: "tool_result", tool_use_id: r.id, content: r.content })), ...(note ? [{ type: "text", text: note }] : [])] }),
  };
}

export const toolCall = (name, input, id = `t_${name}`) => ({
  stopReason: "tool_use",
  toolCalls: [{ id, name, input }],
});

export const finalAnswer = (obj) => ({
  stopReason: "end_turn",
  text: JSON.stringify({
    recommendedPackageSlugs: [],
    recommendedHotelSlugs: [],
    itinerary: null,
    suggestions: [],
    ...obj,
  }),
});
