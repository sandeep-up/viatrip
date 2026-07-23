import { useState } from "react";
import { motion } from "framer-motion";
import { HiOutlineMail, HiCheckCircle } from "react-icons/hi";

import Container from "../../ui/Container";
import { miscApi } from "../../../services/resourceService";

function Newsletter() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ status: "idle", message: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;
    setState({ status: "loading", message: "" });
    try {
      await miscApi.subscribeNewsletter(email);
      setState({
        status: "success",
        message: "You're on the list! Look for our next journey in your inbox.",
      });
      setEmail("");
    } catch (err) {
      setState({
        status: "error",
        message: err.response?.data?.message || "Something went wrong. Try again in a moment.",
      });
    }
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-saffron-500 via-saffron-600 to-saffron-700 py-16 md:py-24">
      {/* Decorative rings */}
      <span
        aria-hidden
        className="absolute -left-24 -top-24 h-72 w-72 rounded-full border border-white/15"
      />
      <span
        aria-hidden
        className="absolute -right-32 -bottom-32 h-96 w-96 rounded-full border border-white/10"
      />

      <Container className="relative grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.42em] text-white/80">
            Newsletter
          </p>
          <h2 className="mt-3 font-heading text-3xl font-bold leading-tight text-white sm:text-4xl md:text-5xl">
            Blessings, directly to your inbox
          </h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-white/85 sm:text-lg">
            One thoughtful email a month — new yatras, festival dates, temple stories and quiet member-only offers. No spam, ever.
          </p>
        </motion.div>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <div className="flex flex-col gap-3 rounded-2xl bg-white/95 p-3 shadow-[0_25px_60px_-25px_rgba(0,0,0,0.5)] backdrop-blur sm:flex-row sm:items-center sm:rounded-full sm:p-2">
            <label className="flex flex-1 items-center gap-3 rounded-xl bg-cream-50 px-4 py-3 sm:rounded-full">
              <HiOutlineMail className="h-5 w-5 text-saffron-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-transparent text-sm font-medium text-ink-900 placeholder:text-ink-500/70 focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={state.status === "loading"}
              className="inline-flex items-center justify-center rounded-xl bg-ink-900 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-ink-700 disabled:opacity-70 sm:rounded-full sm:px-8"
            >
              {state.status === "loading" ? "Subscribing…" : "Subscribe"}
            </button>
          </div>

          {state.status === "success" && (
            <p className="mt-4 flex items-center gap-2 text-sm font-medium text-white">
              <HiCheckCircle className="h-5 w-5" /> {state.message}
            </p>
          )}
          {state.status === "error" && (
            <p className="mt-4 text-sm font-medium text-white/90">
              {state.message}
            </p>
          )}
        </motion.form>
      </Container>
    </section>
  );
}

export default Newsletter;
