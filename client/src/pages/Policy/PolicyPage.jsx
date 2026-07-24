import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import Seo from "../../components/common/Seo";
import { useSite } from "../../context/SiteContext";

/**
 * Sensible default text so these pages are never blank. The moment a Website
 * Manager saves content in Admin → Site Content → Policies, the DB value takes
 * over. So content is editable (not hardcoded) but never empty out of the box.
 */
const DEFAULTS = {
  helpCenter:
    "Welcome to the ViaTrip Help Center.\nNeed help with a booking, payment, or your yatra? Our team is available Mon–Sat, 9 AM–8 PM IST.\nCall or WhatsApp us using the numbers on our Contact page, or email us and we'll respond within a few hours.",
  booking:
    "Booking Policy\nA booking is confirmed once the advance payment is received via our secure Razorpay gateway.\nThe balance is due 15 days before departure.\nPrices are per person on twin-sharing unless stated otherwise.\nGovernment-issued ID is mandatory for every traveller.",
  refunds:
    "Cancellation & Refund Policy\n15 days or more before departure — full refund (100%).\n14 to 7 days before departure — 50% refund.\nLess than 7 days before departure — no refund.\nApproved refunds are returned to your original payment method via Razorpay and are initiated within 24 hours (5–7 business days to reflect).\nIf ViaTrip cancels a departure, you receive a full refund regardless of timing.",
  terms:
    "Terms & Conditions\nBy booking with ViaTrip you agree to provide accurate details and follow temple etiquette, local laws, and your yatra manager's guidance.\nPayments are processed securely via Razorpay; we never store your card details.\nViaTrip is not liable for delays caused by weather, transport, or temple authorities.\nThese terms are governed by the laws of India.",
  privacy:
    "Privacy Policy\nWe collect only the information needed to serve your booking.\nPayment details are handled entirely by Razorpay — we never see or store them.\nWe never sell your data and share it only with the providers required to deliver your yatra.\nGuide verification documents are visible only to ViaTrip admins.\nEmail us to access, correct, or delete your data.",
};

/**
 * One component powers Help Center + all policy pages. Content comes from
 * SiteContent.policies[policyKey] (editable by the Website Manager), falling
 * back to a built-in default so the page is never empty.
 */
function PolicyPage({ policyKey, title, eyebrow, description }) {
  const site = useSite();
  const raw = site.policies?.[policyKey] || DEFAULTS[policyKey] || "";
  const paragraphs = raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      <Seo title={title} description={description} />
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        crumbs={[{ label: "Home", to: "/" }, { label: title, to: "#" }]}
      />
      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="mx-auto max-w-3xl rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_20px_60px_-30px_rgba(89,42,12,0.3)] sm:p-10">
          {paragraphs.length === 0 ? (
            <p className="text-ink-500">
              This page hasn't been written yet. A Website Manager can add it in
              Admin → Site Content → Policies.
            </p>
          ) : (
            <div className="space-y-4">
              {paragraphs.map((p, i) => (
                <p key={i} className="text-sm leading-relaxed text-ink-500 sm:text-base">
                  {p}
                </p>
              ))}
            </div>
          )}
        </div>
      </Section>
    </>
  );
}

export default PolicyPage;
