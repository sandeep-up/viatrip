import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HiOutlineMail, HiKey, HiOutlineLockClosed } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import Seo from "../../components/common/Seo";
import { useAuth } from "../../context/AuthContext";

/**
 * Forgot password → email OTP → set a new password. On success the user is
 * signed in and sent to their dashboard.
 */
function ForgotPassword() {
  const { forgotPassword, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [stage, setStage] = useState("email"); // email | reset
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const send = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      await forgotPassword(email);
      setNote("If an account exists for that email, a reset code has been sent.");
      setStage("reset");
    } catch (err) {
      setError(err.response?.data?.message || "Could not send reset code");
    } finally { setBusy(false); }
  };

  const reset = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      await resetPassword({ email, code, password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Incorrect code or weak password");
    } finally { setBusy(false); }
  };

  return (
    <>
      <Seo title="Reset password" />
      <PageHeader
        eyebrow="Account"
        title="Reset your password"
        description="We'll email you a one-time code to set a new password."
        crumbs={[{ label: "Home", to: "/" }, { label: "Reset password", to: "/forgot-password" }]}
      />
      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="mx-auto max-w-md rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)] sm:p-8">
          {note && <p className="mb-4 rounded-xl bg-cream-100 p-3 text-xs text-ink-500">{note}</p>}
          {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-700">{error}</p>}

          {stage === "email" ? (
            <form onSubmit={send} className="space-y-4">
              <Field label="Email" icon={<HiOutlineMail />}>
                <input required autoFocus type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="you@example.com" />
              </Field>
              <Submit busy={busy}>Send reset code</Submit>
            </form>
          ) : (
            <form onSubmit={reset} className="space-y-4">
              <Field label="6-digit code" icon={<HiKey />}>
                <input required autoFocus inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className={`${inputClass} text-center tracking-[0.4em]`} placeholder="••••••" />
              </Field>
              <Field label="New password" icon={<HiOutlineLockClosed />}>
                <input required type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} placeholder="At least 8 characters" />
              </Field>
              <Submit busy={busy}>Set new password</Submit>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-ink-500">
            <Link to="/login" className="font-semibold text-saffron-600 hover:underline">Back to sign in</Link>
          </p>
        </div>
      </Section>
    </>
  );
}

const inputClass = "w-full bg-transparent text-sm font-medium text-ink-900 placeholder:text-ink-500/60 outline-none";

function Field({ label, icon, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</span>
      <div className="flex items-center gap-3 rounded-xl border border-cream-200 bg-cream-50 px-4 py-3 transition-colors focus-within:border-saffron-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-saffron-200">
        <span className="text-saffron-500">{icon}</span>
        {children}
      </div>
    </label>
  );
}
function Submit({ busy, children }) {
  return (
    <button type="submit" disabled={busy} className="w-full rounded-full bg-saffron-500 py-3.5 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.6)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600 disabled:opacity-70">
      {busy ? "Please wait…" : children}
    </button>
  );
}

export default ForgotPassword;
