import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineCheckCircle, HiOutlineClock, HiOutlineXCircle } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import ImageUploader from "../../components/admin/ImageUploader";
import Seo from "../../components/common/Seo";

import { useAuth } from "../../context/AuthContext";
import { guideApi } from "../../services/guideService";

/**
 * User-facing "Become a Guide" application. Collects KYC-style details
 * (Aadhaar, phone, documents) and submits for admin approval. If the user
 * already applied, shows their current status instead of the form.
 */
function BecomeGuide() {
  const { user, refetchMe } = useAuth();
  const [application, setApplication] = useState(undefined); // undefined=loading
  const [error, setError] = useState("");

  useEffect(() => {
    guideApi.myApplication().then((a) => setApplication(a || null)).catch(() => setApplication(null));
  }, []);

  // Already a guide → point them to their dashboard.
  if (user?.role === "guide") {
    return (
      <StatusShell
        icon={<HiOutlineCheckCircle className="h-14 w-14 text-emerald-500" />}
        title="You're an approved guide"
        body="Head to your guide dashboard to see the bookings assigned to you."
        cta={{ to: "/guide", label: "Go to guide dashboard" }}
      />
    );
  }

  if (application === undefined) {
    return <div className="flex min-h-[60vh] items-center justify-center pt-24 text-ink-500">Loading…</div>;
  }

  if (application?.status === "pending") {
    return (
      <StatusShell
        icon={<HiOutlineClock className="h-14 w-14 text-amber-500" />}
        title="Application under review"
        body="Thanks for applying! Our admin team is verifying your details. You'll get access to the guide dashboard once approved."
      />
    );
  }

  // Rejected or never applied → show the form (rejected can resubmit).
  return (
    <>
      <Seo title="Become a Guide" description="Join ViaTrip as a verified pilgrimage guide." />
      <PageHeader
        eyebrow="Careers"
        title="Become a ViaTrip Guide"
        description="Share your knowledge of India's sacred cities. Apply below — our team verifies every guide before approval."
        crumbs={[{ label: "Home", to: "/" }, { label: "Become a Guide", to: "/become-a-guide" }]}
      />
      <Section tone="cream" className="!pt-14 md:!pt-20">
        {application?.status === "rejected" && (
          <div className="mx-auto mb-6 max-w-2xl rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">
            <HiOutlineXCircle className="mr-1 inline h-5 w-5 align-[-3px]" />
            Your previous application was not approved
            {application.rejectionReason ? `: ${application.rejectionReason}` : "."}
            {" "}You can update your details and resubmit below.
          </div>
        )}
        {error && <p className="mx-auto mb-6 max-w-2xl rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

        <ApplyForm
          initial={application}
          defaults={{ fullName: user?.name || "", phone: user?.phone || "" }}
          onError={setError}
          onSubmitted={async () => {
            await refetchMe();
            const a = await guideApi.myApplication();
            setApplication(a || null);
          }}
        />
      </Section>
    </>
  );
}

function ApplyForm({ initial, defaults, onError, onSubmitted }) {
  const [form, setForm] = useState({
    fullName: initial?.fullName || defaults.fullName || "",
    phone: initial?.phone || defaults.phone || "",
    aadhaarNumber: initial?.aadhaarNumber || "",
    aadhaarImageUrl: initial?.aadhaarImageUrl || "",
    photoUrl: initial?.photoUrl || "",
    city: initial?.city || "",
    address: initial?.address || "",
    experienceYears: initial?.experienceYears ?? 0,
    languages: (initial?.languages || []).join(", "),
    bio: initial?.bio || "",
  });
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    onError("");
    setBusy(true);
    try {
      await guideApi.apply({
        ...form,
        experienceYears: Number(form.experienceYears) || 0,
        languages: form.languages.split(",").map((s) => s.trim()).filter(Boolean),
      });
      await onSubmitted();
    } catch (err) {
      onError(err.response?.data?.message || err.response?.data?.details?.[0]?.message || "Submission failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-4 rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)] sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name (as on Aadhaar)"><input required value={form.fullName} onChange={set("fullName")} className={inputClass} /></Field>
        <Field label="Phone / WhatsApp"><input required value={form.phone} onChange={set("phone")} className={inputClass} placeholder="+91 98765 43210" /></Field>
        <Field label="Aadhaar number (12 digits)"><input required value={form.aadhaarNumber} onChange={set("aadhaarNumber")} className={inputClass} inputMode="numeric" maxLength={12} placeholder="123412341234" /></Field>
        <Field label="City you guide in"><input required value={form.city} onChange={set("city")} className={inputClass} placeholder="Varanasi" /></Field>
        <Field label="Years of experience"><input type="number" min={0} value={form.experienceYears} onChange={set("experienceYears")} className={inputClass} /></Field>
        <Field label="Languages (comma separated)"><input value={form.languages} onChange={set("languages")} className={inputClass} placeholder="Hindi, English, Sanskrit" /></Field>
      </div>

      <Field label="Address (optional)"><input value={form.address} onChange={set("address")} className={inputClass} /></Field>
      <Field label="About you (optional)"><textarea rows={3} value={form.bio} onChange={set("bio")} className={`${inputClass} resize-y`} placeholder="Tell pilgrims about your experience and specialities…" /></Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <ImageUploader label="Your photo" value={form.photoUrl} onChange={(v) => setForm({ ...form, photoUrl: v })} />
        <ImageUploader label="Aadhaar card scan" value={form.aadhaarImageUrl} onChange={(v) => setForm({ ...form, aadhaarImageUrl: v })} />
      </div>

      <p className="text-xs text-ink-500">
        Your documents are used only to verify your identity and are visible only to ViaTrip admins.
      </p>

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-saffron-500 py-3.5 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.6)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600 disabled:opacity-60 sm:w-auto sm:px-10"
      >
        {busy ? "Submitting…" : "Submit application"}
      </button>
    </form>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</span>
      {children}
    </label>
  );
}

function StatusShell({ icon, title, body, cta }) {
  return (
    <>
      <PageHeader eyebrow="Guide Program" title="Become a ViaTrip Guide" crumbs={[{ label: "Home", to: "/" }, { label: "Become a Guide", to: "/become-a-guide" }]} />
      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="mx-auto max-w-lg rounded-3xl border border-cream-200 bg-white p-10 text-center shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)]">
          <div className="mx-auto mb-4 flex justify-center">{icon}</div>
          <h2 className="font-heading text-2xl font-bold text-ink-900">{title}</h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-500">{body}</p>
          {cta && (
            <Link to={cta.to} className="mt-6 inline-block rounded-full bg-saffron-500 px-6 py-3 text-sm font-semibold text-white hover:bg-saffron-600">
              {cta.label}
            </Link>
          )}
        </div>
      </Section>
    </>
  );
}

const inputClass =
  "w-full rounded-xl border border-cream-200 bg-cream-50 px-4 py-3 text-sm font-medium text-ink-900 outline-none transition-colors focus:border-saffron-400 focus:bg-white focus:ring-2 focus:ring-saffron-200";

export default BecomeGuide;
