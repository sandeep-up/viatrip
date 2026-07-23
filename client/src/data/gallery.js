import images from "../assets/images";

/**
 * Home-page gallery grid.
 * `span` is a semantic key ("wide" | "tall" | "hero" | "regular") — the
 * Gallery component maps it to real Tailwind classes so the JIT scanner
 * can see them as static strings.
 */

const gallery = {
  eyebrow: "Moments in Motion",
  title: "Whispers from our journeys",
  description:
    "Ghats at dawn, aartis at dusk, and everything sacred in between — captured by our yatris and photographers.",

  items: [
    { id: 1, src: images.gallery[1], alt: "Ganga aarti at Varanasi",          span: "hero" },
    { id: 2, src: images.gallery[2], alt: "Diyas floating on the Saryu",      span: "regular" },
    { id: 3, src: images.gallery[3], alt: "Sunrise boat ride at Assi Ghat",   span: "regular" },
    { id: 4, src: images.gallery[4], alt: "Ram Mandir at dawn",               span: "tall" },
    { id: 5, src: images.gallery[5], alt: "Banke Bihari temple courtyard",    span: "regular" },
    { id: 6, src: images.gallery[6], alt: "Prem Mandir illuminated at night", span: "wide" },
  ],
};

export default gallery;
