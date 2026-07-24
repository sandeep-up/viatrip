import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { HiOutlineMail, HiOutlinePhone, HiCheckCircle, HiKey } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import { useAuth } from "../../context/AuthContext";

/**
 * Account verification — email (works with SMTP today) and phone (needs an SMS
 * gateway to deliver; until then the code prints to the server logs).
 * Reused after signup and from the dashboard.
 */
function VerifyAccount() {
  const { user, initializing } = useAuth();
  const navigate = useNavigate();

  if (initializing) return <div className="flex min-h-[60vh] items-center justify-center pt-24 text-ink-500">Loading…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: "/verify" }} />;

  const bothDone = user.emailVerified && (user.phoneVerified || !user.phone);

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Verify your account"
        description="Verify your email (and phone) to unlock bookings."
        crumbs={[{ label: "Home", to: "/" }, { label: "Verify", to: "/verify" }]}
      />
      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="mx-auto max-w-md space-y-5">
          <VerifyCard
            channel="email"
            icon={<HiOutlineMail className="h-6 w-6" />}
            label="Email"
            destination={user.email}
            verified={user.emailVerified}
          />
          <VerifyCard
            channel="phone"
            icon={<HiOutlinePhone className="h-6 w-6" />}
            label="Phone"
            destination={user.phone}
            verified={user.phoneVerified}
            missing={!user.phone}
          />

          {bothDone && (
            <button
              onClick={() => navigate("/dashboard")}
              className="w-full rounded-full bg-saffron-500 py-3.5 text-sm font-semibold text-white hover:bg-saffron-600"
            >
              All set — go to my dashboard
            </button>
          )}
        </div>
      </Section>
    </>
  );
}

function VerifyCard({ channel, icon, label, destination, verified, missing }) {
  const { sendVerification, confirmVerification } = useAuth();
  const [stage, setStage] = useState("idle"); // idle | sent
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const send = async () => {
    setBusy(true); setMsg({ type: "", text: "" });
    try {
      await sendVerification(channel);
      setStage("sent");
      setMsg({ type: "ok", text: `Code sent to your ${label.toLowerCase()}.` });
    } catch (e) {
      setMsg({ type: "err", text: e.response?.data?.message || "Could not send code" });
    } finally { setBusy(false); }
  };

  const confirm = async () => {
    setBusy(true); setMsg({ type: "", text: "" });
    try {
      await confirmVerification(channel, code);
      setMsg({ type: "ok", text: `${label} verified!` });
    } catch (e) {
      setMsg({ type: "err", text: e.response?.data?.message || "Incorrect code" });
    } finally { setBusy(false); }
  };

  return (
    <div className="rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_20px_60px_-30px_rgba(89,42,12,0.3)]">
      <div className="flex items-center gap-3">
        <span className={`flex h-11 w-11 items-center justify-center rounded-full ${verified ? "bg-emerald-500/10 text-emerald-600" : "bg-saffron-500/10 text-saffron-600"}`}>
          {verified ? <HiCheckCircle className="h-6 w-6" /> : icon}
        </span>
        <div className="min-w-0">
          <p className="font-heading text-base font-bold text-ink-900">{label}</p>
          <p className="truncate text-xs text-ink-500">{destination || "Not provided"}</p>
        </div>
        {verified && <span className="ml-auto text-xs font-bold uppercase tracking-widest text-emerald-600">Verified</span>}
      </div>

      {!verified && (
        <div className="mt-4">
          {missing ? (
            <p className="text-xs text-ink-500">Add a phone number in your profile first, then come back to verify it.</p>
          ) : stage === "idle" ? (
            <button onClick={send} disabled={busy} className="rounded-full bg-saffron-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-saffron-600 disabled:opacity-60">
              {busy ? "Sending…" : `Send code to ${label.toLowerCase()}`}
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex flex-1 items-center gap-2 rounded-xl border border-cream-200 bg-cream-50 px-3 py-2">
                <HiKey className="h-4 w-4 text-saffron-500" />
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="6-digit code"
                  className="w-full bg-transparent text-sm outline-none tracking-widest"
                />
              </label>
              <button onClick={confirm} disabled={busy || code.length < 6} className="rounded-full bg-saffron-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-saffron-600 disabled:opacity-50">
                Verify
              </button>
              <button onClick={send} disabled={busy} className="text-xs font-semibold text-saffron-600 hover:underline">Resend</button>
            </div>
          )}
        </div>
      )}

      {msg.text && (
        <p className={`mt-3 text-xs ${msg.type === "err" ? "text-rose-700" : "text-emerald-700"}`}>{msg.text}</p>
      )}
    </div>
  );
}

export default VerifyAccount;
