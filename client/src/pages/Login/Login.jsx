import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { HiOutlineMail, HiOutlineLockClosed, HiOutlinePhone, HiKey } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import GoogleSignInButton from "../../components/auth/GoogleSignInButton";
import { useAuth } from "../../context/AuthContext";

const TABS = [
  { key: "password", label: "Email + Password" },
  { key: "otp",      label: "Email OTP" },
];

function Login() {
  const [tab, setTab] = useState("password");
  const { loginWithPassword, beginOtp, verifyOtp } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Password mode
  const [pw, setPw] = useState({ email: "", password: "" });

  // OTP mode
  const [otpStage, setOtpStage] = useState("request"); // 'request' | 'verify'
  const [otp, setOtp] = useState({ destination: "", code: "", name: "" });

  // After login, honour where they were headed, else send each role home.
  const homeFor = (u) => {
    if (location.state?.from) return location.state.from;
    if (u?.role === "admin" || u?.role === "manager") return "/admin";
    if (u?.role === "guide") return "/guide";
    return "/dashboard";
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const u = await loginWithPassword(pw);
      navigate(homeFor(u), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally { setBusy(false); }
  };

  const handleOtpRequest = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      await beginOtp({ channel: "email", destination: otp.destination });
      setOtpStage("verify");
    } catch (err) {
      setError(err.response?.data?.message || "Could not send code");
    } finally { setBusy(false); }
  };

  const handleOtpVerify = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const { user: u } = await verifyOtp({
        channel: "email",
        destination: otp.destination,
        code: otp.code,
        name: otp.name || undefined,
      });
      navigate(homeFor(u), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Verification failed");
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader
        eyebrow="Welcome"
        title="Sign in to ViaTrip"
        description="Book faster, save wishlists and track your yatras — all from your ViaTrip account."
        crumbs={[{ label: "Home", to: "/" }, { label: "Sign in", to: "/login" }]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="mx-auto max-w-md rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)] sm:p-8">
          {/* Tabs */}
          <div role="tablist" className="flex rounded-full bg-cream-100 p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => { setTab(t.key); setOtpStage("request"); setError(""); }}
                className={`flex-1 rounded-full py-2 text-xs font-semibold transition-all ${
                  tab === t.key
                    ? "bg-white text-ink-900 shadow-sm"
                    : "text-ink-500 hover:text-ink-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && (
            <p className="mt-5 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          {tab === "password" && (
            <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
              <Field label="Email" icon={<HiOutlineMail />}>
                <input
                  type="email" required autoFocus autoComplete="email"
                  value={pw.email}
                  onChange={(e) => setPw({ ...pw, email: e.target.value })}
                  className={inputClass}
                  placeholder="you@example.com"
                />
              </Field>
              <Field label="Password" icon={<HiOutlineLockClosed />}>
                <input
                  type="password" required autoComplete="current-password"
                  value={pw.password}
                  onChange={(e) => setPw({ ...pw, password: e.target.value })}
                  className={inputClass}
                  placeholder="••••••••"
                />
              </Field>
              <SubmitButton busy={busy}>Sign in</SubmitButton>
              <p className="text-center text-xs">
                <Link to="/forgot-password" className="font-semibold text-saffron-600 hover:underline">
                  Forgot password?
                </Link>
              </p>
            </form>
          )}

          {tab === "otp" && otpStage === "request" && (
            <form onSubmit={handleOtpRequest} className="mt-6 space-y-4">
              <Field label="Email" icon={<HiOutlineMail />}>
                <input
                  type="email" required autoFocus autoComplete="email"
                  value={otp.destination}
                  onChange={(e) => setOtp({ ...otp, destination: e.target.value })}
                  className={inputClass}
                  placeholder="you@example.com"
                />
              </Field>
              <SubmitButton busy={busy}>Send verification code</SubmitButton>
            </form>
          )}

          {tab === "otp" && otpStage === "verify" && (
            <form onSubmit={handleOtpVerify} className="mt-6 space-y-4">
              <p className="rounded-xl bg-cream-100 p-3 text-xs text-ink-500">
                We sent a 6-digit code to <strong className="text-ink-900">{otp.destination}</strong>.
                <button
                  type="button"
                  className="ml-2 font-semibold text-saffron-600 hover:underline"
                  onClick={() => setOtpStage("request")}
                >
                  Change
                </button>
              </p>
              <Field label="Name (first time only)" icon={<HiOutlinePhone />}>
                <input
                  value={otp.name}
                  onChange={(e) => setOtp({ ...otp, name: e.target.value })}
                  className={inputClass}
                  placeholder="Optional — helps us greet you"
                />
              </Field>
              <Field label="6-digit code" icon={<HiKey />}>
                <input
                  required autoFocus inputMode="numeric" maxLength={6}
                  value={otp.code}
                  onChange={(e) => setOtp({ ...otp, code: e.target.value.replace(/\D/g, "") })}
                  className={`${inputClass} tracking-[0.5em] text-center font-heading text-lg`}
                  placeholder="••••••"
                />
              </Field>
              <SubmitButton busy={busy}>Verify & continue</SubmitButton>
            </form>
          )}

          <GoogleSignInButton
            onSuccess={() => navigate(location.state?.from || "/dashboard", { replace: true })}
            onError={setError}
          />

          <p className="mt-6 text-center text-sm text-ink-500">
            New to ViaTrip?{" "}
            <Link to="/register" className="font-semibold text-saffron-600 hover:underline">
              Create an account
            </Link>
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
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        {label}
      </span>
      <div className="flex items-center gap-3 rounded-xl border border-cream-200 bg-cream-50 px-4 py-3 transition-colors focus-within:border-saffron-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-saffron-200">
        <span className="text-saffron-500">{icon}</span>
        {children}
      </div>
    </label>
  );
}

function SubmitButton({ busy, children }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full rounded-full bg-saffron-500 py-3.5 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.6)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600 disabled:opacity-70"
    >
      {busy ? "Please wait…" : children}
    </button>
  );
}

export default Login;
