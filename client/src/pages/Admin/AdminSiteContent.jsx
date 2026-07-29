import { useEffect, useState } from "react";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import ImageUploader from "../../components/admin/ImageUploader";
import JsonField from "../../components/admin/JsonField";
import { adminApi } from "../../services/adminService";

/**
 * Website Manager: edit all site-wide content (brand, hero, stats, contact,
 * socials, footer, legal). Loads the singleton, edits in place, PUTs the whole
 * object. Nested arrays (stats, footer columns, search options) use a JSON
 * editor — small, stable shapes where JSON is the fastest editor.
 */
function AdminSiteContent() {
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi.getSiteContent().then(setDoc).catch((e) =>
      setError(e.response?.data?.message || "Failed to load")
    );
  }, []);

  if (!doc) {
    return (
      <>
        <AdminPageHeader title="Site Content" />
        <p className="text-ink-500">{error || "Loading…"}</p>
      </>
    );
  }

  // Helpers to update nested sections immutably.
  const setSection = (section, patch) =>
    setDoc((d) => ({ ...d, [section]: { ...(d[section] || {}), ...patch } }));
  const setField = (section, key, value) => setSection(section, { [key]: value });

  const save = async () => {
    setSaving(true); setError(""); setSaved("");
    try {
      const updated = await adminApi.updateSiteContent(doc);
      setDoc(updated);
      setSaved("Saved! Changes are live on the website.");
      setTimeout(() => setSaved(""), 4000);
    } catch (e) {
      setError(e.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const brand = doc.brand || {};
  const hero = doc.hero || {};
  const contact = doc.contact || {};
  const address = contact.address || {};
  const socials = doc.socials || {};
  const legal = doc.legal || {};
  const booking = doc.booking || {};
  const policies = doc.policies || {};

  return (
    <>
      <AdminPageHeader
        title="Site Content"
        subtitle="Everything here is live on the public website. No redeploy needed."
        actions={
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-full bg-saffron-500 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.5)] hover:bg-saffron-600 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save all changes"}
          </button>
        }
      />

      {error && <Banner tone="error">{error}</Banner>}
      {saved && <Banner tone="success">{saved}</Banner>}

      <div className="space-y-8">
        {/* Brand */}
        <Card title="Brand">
          <Grid>
            <Text label="Company name" value={brand.name} onChange={(v) => setField("brand", "name", v)} />
            <Text label="Tagline" value={brand.tagline} onChange={(v) => setField("brand", "tagline", v)} />
          </Grid>
          <Text label="Short description" value={brand.description} onChange={(v) => setField("brand", "description", v)} />
          <Grid>
            <ImageUploader label="Logo" value={brand.logoUrl} onChange={(v) => setField("brand", "logoUrl", v)} />
            <ImageUploader label="Favicon" value={brand.faviconUrl} onChange={(v) => setField("brand", "faviconUrl", v)} />
          </Grid>
        </Card>

        {/* Hero */}
        <Card title="Hero Section">
          <ImageUploader label="Hero background image" value={hero.backgroundUrl} onChange={(v) => setField("hero", "backgroundUrl", v)} />
          <Text label="Eyebrow (small text above title)" value={hero.eyebrow} onChange={(v) => setField("hero", "eyebrow", v)} />
          <Grid>
            <Text label="Headline — first part (white)" value={hero.headlineLead} onChange={(v) => setField("hero", "headlineLead", v)} />
            <Text label="Headline — accent (gold)" value={hero.headlineAccent} onChange={(v) => setField("hero", "headlineAccent", v)} />
          </Grid>
          <Textarea label="Subtitle" value={hero.subtitle} onChange={(v) => setField("hero", "subtitle", v)} />
          <Grid>
            <JsonField label="Primary button {label, href}" value={hero.primaryCta} onChange={(v) => setField("hero", "primaryCta", v)} rows={4} />
            <JsonField label="Secondary button {label, href}" value={hero.secondaryCta} onChange={(v) => setField("hero", "secondaryCta", v)} rows={4} />
          </Grid>
          <Grid>
            <JsonField label="Search: destinations [{value,label}]" value={hero.searchDestinations} onChange={(v) => setField("hero", "searchDestinations", v)} />
            <JsonField label="Search: durations [{value,label}]" value={hero.searchDurations} onChange={(v) => setField("hero", "searchDurations", v)} />
          </Grid>
        </Card>

        {/* Stats */}
        <Card title="Statistics Band">
          <JsonField label="Stats [{value, label}]" value={doc.stats} onChange={(v) => setDoc((d) => ({ ...d, stats: v || [] }))} rows={8} />
        </Card>

        {/* Contact */}
        <Card title="Contact & Company Info">
          <Grid>
            <Text label="Phone" value={contact.phone} onChange={(v) => setField("contact", "phone", v)} />
            <Text label="Phone link (tel:...)" value={contact.phoneHref} onChange={(v) => setField("contact", "phoneHref", v)} />
            <Text label="Email" value={contact.email} onChange={(v) => setField("contact", "email", v)} />
            <Text label="Email link (mailto:...)" value={contact.emailHref} onChange={(v) => setField("contact", "emailHref", v)} />
            <Text label="WhatsApp number" value={contact.whatsapp} onChange={(v) => setField("contact", "whatsapp", v)} />
            <Text label="WhatsApp link (https://wa.me/...)" value={contact.whatsappHref} onChange={(v) => setField("contact", "whatsappHref", v)} />
          </Grid>
          <Text label="Office hours" value={contact.hours} onChange={(v) => setField("contact", "hours", v)} />
          <Text label="Google Maps embed URL" value={contact.mapEmbedUrl} onChange={(v) => setField("contact", "mapEmbedUrl", v)} />
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-widest text-ink-500">Address</p>
          <Grid>
            <Text label="Line 1" value={address.line1} onChange={(v) => setSection("contact", { address: { ...address, line1: v } })} />
            <Text label="Line 2" value={address.line2} onChange={(v) => setSection("contact", { address: { ...address, line2: v } })} />
            <Text label="City" value={address.city} onChange={(v) => setSection("contact", { address: { ...address, city: v } })} />
            <Text label="State" value={address.state} onChange={(v) => setSection("contact", { address: { ...address, state: v } })} />
            <Text label="Pincode" value={address.pincode} onChange={(v) => setSection("contact", { address: { ...address, pincode: v } })} />
            <Text label="Country" value={address.country} onChange={(v) => setSection("contact", { address: { ...address, country: v } })} />
          </Grid>
        </Card>

        {/* Socials */}
        <Card title="Social Media Links">
          <Grid>
            <Text label="Instagram" value={socials.instagram} onChange={(v) => setField("socials", "instagram", v)} />
            <Text label="Facebook" value={socials.facebook} onChange={(v) => setField("socials", "facebook", v)} />
            <Text label="YouTube" value={socials.youtube} onChange={(v) => setField("socials", "youtube", v)} />
            <Text label="X (Twitter)" value={socials.twitter} onChange={(v) => setField("socials", "twitter", v)} />
          </Grid>
        </Card>

        {/* Footer */}
        <Card title="Footer">
          <Textarea label="Footer intro paragraph" value={doc.footer?.intro} onChange={(v) => setSection("footer", { intro: v })} />
          <JsonField label="Link columns [{title, links:[{label,to}]}]" value={doc.footer?.columns} onChange={(v) => setSection("footer", { columns: v || [] })} rows={12} />
          <JsonField label="Payment badges (string[])" value={doc.footer?.payments} onChange={(v) => setSection("footer", { payments: v || [] })} rows={4} />
        </Card>

        {/* Legal */}
        <Card title="Legal">
          <Grid>
            <Text label="Legal entity name" value={legal.entity} onChange={(v) => setField("legal", "entity", v)} />
            <Text label="GSTIN" value={legal.gstin} onChange={(v) => setField("legal", "gstin", v)} />
          </Grid>
        </Card>

        {/* Navigation */}
        <Card title="Navigation Menu">
          <p className="text-xs text-ink-500">
            The main menu. Leave empty to use the built-in default — the site never
            renders without navigation.
          </p>
          <JsonField
            label="Menu items [{name, path}]"
            rows={10}
            value={doc.navigation}
            onChange={(v) => setDoc((d) => ({ ...d, navigation: v || [] }))}
          />
        </Card>

        {/* Home: Why Choose Us */}
        <Card title='Home — "Why Choose Us"'>
          <Grid>
            <Text label="Eyebrow" value={doc.whyChooseUs?.eyebrow} onChange={(v) => setField("whyChooseUs", "eyebrow", v)} />
            <Text label="Title"   value={doc.whyChooseUs?.title}   onChange={(v) => setField("whyChooseUs", "title", v)} />
          </Grid>
          <Textarea label="Description" value={doc.whyChooseUs?.description} onChange={(v) => setField("whyChooseUs", "description", v)} />
          <JsonField
            label="Pillars [{icon, title, body}] — icon is a key like temple / pandit / shield"
            rows={14}
            value={doc.whyChooseUs?.pillars}
            onChange={(v) => setField("whyChooseUs", "pillars", v || [])}
          />
        </Card>

        {/* Home: How it works */}
        <Card title='Home — "How It Works"'>
          <Grid>
            <Text label="Eyebrow" value={doc.process?.eyebrow} onChange={(v) => setField("process", "eyebrow", v)} />
            <Text label="Title"   value={doc.process?.title}   onChange={(v) => setField("process", "title", v)} />
          </Grid>
          <Textarea label="Description" value={doc.process?.description} onChange={(v) => setField("process", "description", v)} />
          <JsonField
            label="Steps [{number, icon, title, body}]"
            rows={14}
            value={doc.process?.steps}
            onChange={(v) => setField("process", "steps", v || [])}
          />
        </Card>

        {/* About page */}
        <Card title="About Page">
          <Grid>
            <Text label="Eyebrow" value={doc.about?.eyebrow} onChange={(v) => setField("about", "eyebrow", v)} />
            <Text label="Title"   value={doc.about?.title}   onChange={(v) => setField("about", "title", v)} />
          </Grid>
          <Textarea label="Description" value={doc.about?.description} onChange={(v) => setField("about", "description", v)} />
          <JsonField label="Story paragraphs (string[])" rows={8}  value={doc.about?.story}   onChange={(v) => setField("about", "story", v || [])} />
          <JsonField label="Numbers [{value, label}]"    rows={8}  value={doc.about?.numbers} onChange={(v) => setField("about", "numbers", v || [])} />
          <JsonField label="Values [{title, body}]"      rows={10} value={doc.about?.values}  onChange={(v) => setField("about", "values", v || [])} />
          <JsonField label="Team [{name, role}]"         rows={10} value={doc.about?.team}    onChange={(v) => setField("about", "team", v || [])} />
        </Card>

        {/* Booking rules */}
        <Card title="Booking Rules">
          <Grid>
            <NumberField label="Tax / GST %" value={booking.taxPercent} onChange={(v) => setField("booking", "taxPercent", v)} />
            <NumberField label="Advance payment %" value={booking.advancePercent} onChange={(v) => setField("booking", "advancePercent", v)} />
          </Grid>
          <label className="flex items-center gap-2 text-sm text-ink-900">
            <input type="checkbox" checked={booking.requireEmailVerification !== false} onChange={(e) => setField("booking", "requireEmailVerification", e.target.checked)} className="h-4 w-4 rounded" />
            Require email verification before booking
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-900">
            <input type="checkbox" checked={Boolean(booking.requirePhoneVerification)} onChange={(e) => setField("booking", "requirePhoneVerification", e.target.checked)} className="h-4 w-4 rounded" />
            Require phone verification before booking (needs an SMS gateway)
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-900">
            <input type="checkbox" checked={booking.autoApproveRefunds !== false} onChange={(e) => setField("booking", "autoApproveRefunds", e.target.checked)} className="h-4 w-4 rounded" />
            Auto-approve refunds (pay out immediately on cancellation — targets the 24-hour promise)
          </label>
          <JsonField
            label="Default refund slabs [{daysBefore, deductionType, deductionValue, label}] — packages may override"
            rows={10}
            value={booking.cancellationRules}
            onChange={(v) => setField("booking", "cancellationRules", v || [])}
          />
        </Card>

        {/* Policy pages */}
        <Card title="Policy Pages (Help, Booking, Refunds, Terms, Privacy)">
          <Textarea label="Help Center" value={policies.helpCenter} onChange={(v) => setField("policies", "helpCenter", v)} />
          <Textarea label="Booking Policy" value={policies.booking} onChange={(v) => setField("policies", "booking", v)} />
          <Textarea label="Cancellation & Refunds" value={policies.refunds} onChange={(v) => setField("policies", "refunds", v)} />
          <Textarea label="Terms & Conditions" value={policies.terms} onChange={(v) => setField("policies", "terms", v)} />
          <Textarea label="Privacy Policy" value={policies.privacy} onChange={(v) => setField("policies", "privacy", v)} />
          <p className="text-xs text-ink-500">Separate paragraphs with a blank line. These appear on /help and /policies/* pages.</p>
        </Card>
      </div>

      <div className="mt-8 flex justify-end">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="rounded-full bg-saffron-500 px-8 py-3 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.5)] hover:bg-saffron-600 disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save all changes"}
        </button>
      </div>
    </>
  );
}

// --- Small building blocks ---
function Card({ title, children }) {
  return (
    <section className="rounded-2xl border border-ink-900/10 bg-white p-6">
      <h2 className="mb-5 font-heading text-lg font-bold text-ink-900">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}
function Grid({ children }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}
function Text({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</span>
      <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </label>
  );
}
function NumberField({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</span>
      <input
        type="number"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        className={inputClass}
      />
    </label>
  );
}
function Textarea({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</span>
      <textarea rows={3} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={`${inputClass} resize-y`} />
    </label>
  );
}
function Banner({ tone, children }) {
  const cls = tone === "error" ? "bg-rose-500/10 text-rose-700" : "bg-emerald-500/10 text-emerald-700";
  return <p className={`mb-6 rounded-xl p-4 text-sm ${cls}`}>{children}</p>;
}
const inputClass =
  "w-full rounded-xl border border-ink-900/10 bg-cream-50 px-4 py-2.5 text-sm text-ink-900 outline-none transition-colors focus:border-saffron-400 focus:bg-white focus:ring-2 focus:ring-saffron-200";

export default AdminSiteContent;
