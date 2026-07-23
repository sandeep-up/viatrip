/**
 * Centralized image manifest.
 *
 * All images used across the site are imported from ONE place so replacing
 * artwork later is a single-file operation. Vite will hash & optimize them
 * automatically at build time.
 *
 * To swap an image:
 *   1. Drop the new file into the matching folder (same filename or update the import).
 *   2. That's it — every consumer updates.
 *
 * Missing images fall back to `placeholder` so the UI never breaks during content edits.
 */

import hero from "./hero/hero.jpg";

// Placeholder — used as a safety fallback wherever a slot has no artwork yet.
const placeholder = hero;
import varanasi from "./destinations/varanasi.jpg";
import ayodhya from "./destinations/ayodhya.jpg";
import prayagraj from "./destinations/prayagraj.jpg";
import mathura from "./destinations/mathura.jpg";
import vrindavan from "./destinations/vrindavan.jpg";
import varanasi_classic from "./packages/varanasi_classic.jpg";
import ayodhya_darshan from "./packages/ayodhya_darshan.jpg";
import triveni_sangam from "./packages/triveni_sangam.jpg";
import braj_parikrama from "./packages/braj_parikrama.jpg";
import custom_yatra from "./packages/custom_yatra.jpg";
import ganga_aarti from "./gallery/ganga_aarti.jpg";
import diyas from "./gallery/diyas.jpg";
import boat_ride from "./gallery/boat_ride.jpg";
// ---------------------------------------------------------------------------
// Destinations
// Drop these under: src/assets/images/destinations/<slug>.jpg
// The imports are commented out until the artwork is added, so the app
// doesn't crash on a missing file. Uncomment as you add each one.
// ---------------------------------------------------------------------------
// import varanasi from "./destinations/varanasi.jpg";
// import ayodhya from "./destinations/ayodhya.jpg";
// import prayagraj from "./destinations/prayagraj.jpg";
// import mathura from "./destinations/mathura.jpg";
// import vrindavan from "./destinations/vrindavan.jpg";

const destinations = {
  varanasi: varanasi,
  ayodhya: ayodhya,
  prayagraj: prayagraj,
  mathura: mathura,
  vrindavan: vrindavan,
};

// ---------------------------------------------------------------------------
// Packages — same pattern; keyed by package slug.
// ---------------------------------------------------------------------------
const packages = {
  "varanasi-classic": varanasi_classic,
  "ayodhya-darshan": ayodhya_darshan,
  "triveni-sangam": triveni_sangam,
  "braj-parikrama": braj_parikrama,
  "custom-yatra": custom_yatra,
};

// ---------------------------------------------------------------------------
// Gallery
// ---------------------------------------------------------------------------
const gallery = {
  1: ganga_aarti,
  2: diyas,
  3: boat_ride,
  4: placeholder,
  5: placeholder,
  6: placeholder,
  7: placeholder,
  8: placeholder,
};

// ---------------------------------------------------------------------------
// Testimonial avatars — keyed by testimonial id.
// ---------------------------------------------------------------------------
const avatars = {
  1: placeholder,
  2: placeholder,
  3: placeholder,
};

const images = {
  hero,
  placeholder,
  destinations,
  packages,
  gallery,
  avatars,
};

export default images;
