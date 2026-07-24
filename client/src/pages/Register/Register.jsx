import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HiOutlineMail, HiOutlineUser, HiOutlinePhone, HiOutlineLockClosed, HiKey } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import Seo from "../../components/common/Seo";
import GoogleSignInButton from "../../components/auth/GoogleSignInButton";
import { useAuth } from "../../context/AuthContext";

/**
 * Signup = details + password, but the account is only VERIFIED (and fully
 * usable) once the email OTP is confirmed.
 *
 * Stage 1: name + email + password (+ optional phone) → creates the account
 *          (unverified) and emails a code.
 * Stage 2: enter the code → email verified → off to the dashboard.
 * Phone can be verified later from the account page (email is required now).
 */
function Register() {
  const { register, confirmVerification, sendVerification } = useAuth();
  const navigate = useNavigate();

  const [stage, setStage] = useState("details"); // details | code
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const createAccount = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const session = await register(form); // creates unverified account + emails OTP + logs in
      if (session?.requiresEmailVerification) setStage("code");
      else navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Could not create your account");
    } finally { setBusy(false); }
  };

  const confirm = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      await confirmVerification("email", code);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Incorrect or expired code");
    } finally { setBusy(false); }
  };

  const resend = async () => {
    setError(""); setBusy(true);
    try { await sendVerification("email"); } catch { /* ignore */ } finally { setBusy(false); }
  };

  return (
    <>
      <Seo title="Create your account" description="Sign up for ViaTrip — verified by a one-time email code." />
      <PageHeader
        eyebrow="Get Started"
        title="Create your ViaTrip account"
        description="Set your details and password, then confirm the code we email you."
        crumbs={[{ label: "Home", to: "/" }, { label: "Register", to: "/register" }]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="mx-auto max-w-md rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)] sm:p-8">
          {error && <p className="mb-5 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-700">{error}</p>}

          {stage === "details" ? (
            <form onSubmit={createAccount} className="space-y-4">
              <Field label="Full name" icon={<HiOutlineUser />}>
                <input required autoFocus value={form.name} onChange={update("name")} className={inputClass} placeholder="Ram Sharma" />
              </Field>
              <Field label="Email (required)" icon={<HiOutlineMail />}>
                <input required type="email" autoComplete="email" value={form.email} onChange={update("email")} className={inputClass} placeholder="you@example.com" />
              </Field>
              <Field label="Phone (verify later, optional)" icon={<HiOutlinePhone />}>
                <input type="tel" autoComplete="tel" value={form.phone} onChange={update("phone")} className={inputClass} placeholder="+91 98765 43210" />
              </Field>
              <Field label="Password" icon={<HiOutlineLockClosed />}>
                <input required type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={update("password")} className={inputClass} placeholder="At least 8 characters" />
              </Field>
              <SubmitButton busy={busy}>Create account</SubmitButton>
            </form>
          ) : (
            <form onSubmit={confirm} className="space-y-4">
              <p className="rounded-xl bg-cream-100 p-3 text-xs text-ink-500">
                Almost done! Enter the 6-digit code sent to <strong className="text-ink-900">{form.email}</strong> to finish signing up.
              </p>
              <Field label="6-digit code" icon={<HiKey />}>
                <input
                  required autoFocus inputMode="numeric" maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  className={`${inputClass} text-center tracking-[0.5em] font-heading text-lg`}
                  placeholder="••••••"
                />
              </Field>
              <SubmitButton busy={busy}>Verify & finish signup</SubmitButton>
              <button type="button" onClick={resend} disabled={busy} className="w-full text-center text-xs font-semibold text-saffron-600 hover:underline">
                Resend code
              </button>
            </form>
          )}

          <GoogleSignInButton
            onSuccess={() => navigate("/dashboard", { replace: true })}
            onError={setError}
          />

          <p className="mt-6 text-center text-sm text-ink-500">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-saffron-600 hover:underline">Sign in</Link>
          </p>
        </div>
      </Section>
    </>
  );
}

const inputClass =
  "w-full bg-transparent text-sm font-medium text-ink-900 placeholder:text-ink-500/60 outline-none";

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

function SubmitButton({ busy, children }) {
  return (
    <button type="submit" disabled={busy} className="w-full rounded-full bg-saffron-500 py-3.5 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.6)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600 disabled:opacity-70">
      {busy ? "Please wait…" : children}
    </button>
  );
}

export default Register;
