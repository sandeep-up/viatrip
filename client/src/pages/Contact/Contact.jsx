import { useState } from "react";
import { HiOutlineMail, HiOutlinePhone, HiOutlineLocationMarker, HiCheckCircle } from "react-icons/hi";
import { FaWhatsapp } from "react-icons/fa6";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import { useSite } from "../../context/SiteContext";
import { miscApi } from "../../services/resourceService";

function Contact() {
  const site = useSite();
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [state, setState] = useState({ status: "idle", message: "" });

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setState({ status: "loading", message: "" });
    try {
      await miscApi.submitContact(form);
      setState({ status: "success", message: "Thank you! Our team will reach out within a few hours." });
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (err) {
      setState({
        status: "error",
        message: err.response?.data?.message || "Something went wrong. Please try again.",
      });
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Get in Touch"
        title="Let's plan your sacred journey"
        description="Our yatra advisors respond within a few hours — every day of the week."
        crumbs={[{ label: "Home", to: "/" }, { label: "Contact", to: "/contact" }]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          {/* Info side */}
          <div className="space-y-4">
            <ContactCard
              icon={<HiOutlinePhone className="h-6 w-6" />}
              title="Call our advisors"
              body={site.contact.phone}
              href={site.contact.phoneHref}
            />
            <ContactCard
              icon={<FaWhatsapp className="h-6 w-6" />}
              title="Chat on WhatsApp"
              body="Usually replies in under 10 minutes"
              href={site.contact.whatsappHref}
              external
            />
            <ContactCard
              icon={<HiOutlineMail className="h-6 w-6" />}
              title="Email us"
              body={site.contact.email}
              href={site.contact.emailHref}
            />
            <ContactCard
              icon={<HiOutlineLocationMarker className="h-6 w-6" />}
              title="Visit our office"
              body={`${site.contact.address.city}`}
            />
            <p className="pt-2 text-xs text-ink-500">{site.contact.hours}</p>
          </div>

          {/* Form side */}
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)] sm:p-8"
          >
            <h2 className="font-heading text-2xl font-bold text-ink-900">
              Send us a note
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              Tell us about your ideal yatra — we'll design it around you.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="Your name" required>
                <input required value={form.name} onChange={update("name")} className={inputClass} placeholder="Ram Sharma" />
              </Field>
              <Field label="Email address" required>
                <input required type="email" value={form.email} onChange={update("email")} className={inputClass} placeholder="you@example.com" />
              </Field>
              <Field label="Phone (optional)" className="sm:col-span-2">
                <input type="tel" value={form.phone} onChange={update("phone")} className={inputClass} placeholder="+91 98765 43210" />
              </Field>
              <Field label="How can we help?" required className="sm:col-span-2">
                <textarea
                  required
                  rows={5}
                  value={form.message}
                  onChange={update("message")}
                  className={`${inputClass} resize-none`}
                  placeholder="I'd like to plan a 4-day Braj Parikrama for a family of 6 in November…"
                />
              </Field>
            </div>

            <button
              type="submit"
              disabled={state.status === "loading"}
              className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-saffron-500 py-4 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.6)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600 disabled:opacity-70 sm:w-auto sm:px-10"
            >
              {state.status === "loading" ? "Sending…" : "Send message"}
            </button>

            {state.status === "success" && (
              <p className="mt-5 flex items-start gap-2 rounded-xl bg-emerald-500/10 p-4 text-sm text-emerald-700">
                <HiCheckCircle className="mt-0.5 h-5 w-5 flex-none" />
                {state.message}
              </p>
            )}
            {state.status === "error" && (
              <p className="mt-5 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">
                {state.message}
              </p>
            )}
          </form>
        </div>
      </Section>
    </>
  );
}

const inputClass =
  "w-full rounded-xl border border-cream-200 bg-cream-50 px-4 py-3 text-sm font-medium text-ink-900 placeholder:text-ink-500/60 outline-none transition-colors focus:border-saffron-400 focus:bg-white focus:ring-2 focus:ring-saffron-200";

function Field({ label, required, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        {label} {required && <span className="text-saffron-500">*</span>}
      </span>
      {children}
    </label>
  );
}

function ContactCard({ icon, title, body, href, external }) {
  const inner = (
    <>
      <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-saffron-500/10 text-saffron-600">
        {icon}
      </span>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
          {title}
        </p>
        <p className="mt-1 font-heading text-base font-semibold text-ink-900">{body}</p>
      </div>
    </>
  );

  const shell =
    "flex items-start gap-4 rounded-2xl border border-cream-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-saffron-300";

  if (!href) return <div className={shell}>{inner}</div>;
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className={shell}
    >
      {inner}
    </a>
  );
}

export default Contact;
