import { Link } from "react-router-dom";
import {
  FaInstagram,
  FaFacebookF,
  FaYoutube,
  FaXTwitter,
  FaWhatsapp,
} from "react-icons/fa6";
import {
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineLocationMarker,
} from "react-icons/hi";

import Container from "../ui/Container";
import { useSite } from "../../context/SiteContext";

const socialDefs = [
  { key: "instagram", icon: FaInstagram, label: "Instagram" },
  { key: "facebook",  icon: FaFacebookF, label: "Facebook" },
  { key: "youtube",   icon: FaYoutube,   label: "YouTube" },
  { key: "twitter",   icon: FaXTwitter,  label: "X (Twitter)" },
];

function Footer() {
  const site = useSite();
  const brand = site.brand || {};
  const contact = site.contact || {};
  const address = contact.address || {};
  const socials = site.socials || {};
  const footer = site.footer || {};
  const legal = site.legal || {};

  const activeSocials = socialDefs.filter((s) => socials[s.key]);

  return (
    <footer className="relative bg-ink-900 text-cream-100/85">
      {/* Top thin saffron accent bar */}
      <div className="h-1 w-full bg-gradient-to-r from-saffron-500 via-gold-400 to-saffron-500" />

      <Container className="py-16 md:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          {/* Brand column */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2">
              {brand.logoUrl ? (
                <img src={brand.logoUrl} alt={brand.name} className="h-8 w-auto" />
              ) : (
                <span className="font-heading text-2xl font-bold tracking-wider text-white">
                  {brand.name}
                </span>
              )}
              <span className="h-6 w-px bg-white/20" />
              <span className="text-[10px] uppercase tracking-[0.28em] text-cream-100/70">
                 Where memories begin
              </span>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-relaxed">{footer.intro}</p>

            <ul className="mt-6 space-y-3 text-sm">
              {(address.line1 || address.city) && (
                <li className="flex items-start gap-3">
                  <HiOutlineLocationMarker className="mt-0.5 h-5 w-5 flex-none text-saffron-300" />
                  <span>
                    {[address.line1, address.line2, address.city, address.pincode, address.country]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </li>
              )}
              {contact.phone && (
                <li>
                  <a href={contact.phoneHref} className="flex items-center gap-3 transition-colors hover:text-saffron-300">
                    <HiOutlinePhone className="h-5 w-5 flex-none text-saffron-300" />
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  <a href={contact.emailHref} className="flex items-center gap-3 transition-colors hover:text-saffron-300">
                    <HiOutlineMail className="h-5 w-5 flex-none text-saffron-300" />
                    {contact.email}
                  </a>
                </li>
              )}
              {contact.whatsappHref && (
                <li>
                  <a href={contact.whatsappHref} target="_blank" rel="noreferrer" className="flex items-center gap-3 transition-colors hover:text-saffron-300">
                    <FaWhatsapp className="h-5 w-5 flex-none text-saffron-300" />
                    Chat on WhatsApp
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Link columns */}
          {(footer.columns || []).map((col) => (
            <div key={col.title}>
              <h4 className="font-heading text-sm font-bold uppercase tracking-[0.22em] text-white">
                {col.title}
              </h4>
              <ul className="mt-5 space-y-3 text-sm">
                {(col.links || []).map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className="transition-colors hover:text-saffron-300">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col-reverse items-start justify-between gap-6 border-t border-white/10 pt-8 md:flex-row md:items-center">
          <div className="text-xs text-cream-100/60">
            © {new Date().getFullYear()} {legal.entity || brand.name}. All rights reserved.
            {legal.gstin && <span className="ml-2 opacity-70">GSTIN: {legal.gstin}</span>}
          </div>

          <div className="flex items-center gap-4">
            {(footer.payments || []).length > 0 && (
              <div className="hidden items-center gap-3 md:flex">
                {footer.payments.map((p) => (
                  <span
                    key={p}
                    className="rounded border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-cream-100/70"
                  >
                    {p}
                  </span>
                ))}
              </div>
            )}

            {activeSocials.length > 0 && (
              <div className="flex items-center gap-2">
                {activeSocials.map(({ key, icon: Icon, label }) => (
                  <a
                    key={key}
                    href={socials[key]}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-cream-100 transition-all hover:-translate-y-0.5 hover:border-saffron-400 hover:text-saffron-300"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </Container>
    </footer>
  );
}

export default Footer;
