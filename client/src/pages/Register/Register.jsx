import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HiOutlineMail, HiOutlineLockClosed, HiOutlineUser, HiOutlinePhone } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import { useAuth } from "../../context/AuthContext";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const session = await register(form);
      // New accounts must verify their email before booking.
      navigate(session?.requiresEmailVerification ? "/verify" : "/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Signup failed");
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader
        eyebrow="Get Started"
        title="Create your ViaTrip account"
        description="Save your favourite yatras, track bookings and get invitations to member-only offers."
        crumbs={[{ label: "Home", to: "/" }, { label: "Register", to: "/register" }]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="mx-auto max-w-md rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)] sm:p-8">
          {error && (
            <p className="mb-5 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Full name" icon={<HiOutlineUser />}>
              <input required autoFocus value={form.name} onChange={update("name")} className={inputClass} placeholder="Ram Sharma" />
            </Field>
            <Field label="Email" icon={<HiOutlineMail />}>
              <input required type="email" autoComplete="email" value={form.email} onChange={update("email")} className={inputClass} placeholder="you@example.com" />
            </Field>
            <Field label="Phone (optional)" icon={<HiOutlinePhone />}>
              <input type="tel" autoComplete="tel" value={form.phone} onChange={update("phone")} className={inputClass} placeholder="+91 98765 43210" />
            </Field>
            <Field label="Password" icon={<HiOutlineLockClosed />}>
              <input required type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={update("password")} className={inputClass} placeholder="At least 8 characters" />
            </Field>

            <button
              type="submit" disabled={busy}
              className="w-full rounded-full bg-saffron-500 py-3.5 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.6)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600 disabled:opacity-70"
            >
              {busy ? "Creating your account…" : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-500">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-saffron-600 hover:underline">
              Sign in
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

export default Register;
