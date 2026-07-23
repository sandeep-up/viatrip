/**
 * Design tokens for ViaTrip.
 *
 * These values are ALSO mirrored inside `src/index.css` under Tailwind's
 * @theme layer so they're available as utility classes (bg-saffron-500,
 * text-gold-400, font-heading, etc.). Keep the two in sync when editing.
 */

const theme = {
  colors: {
    saffron: {
      50: "#FFF6EC",
      100: "#FFE8CE",
      200: "#FFCE97",
      300: "#FFB05C",
      400: "#F79535",
      500: "#E77817",
      600: "#C55E0C",
      700: "#9E480A",
      800: "#7A3808",
      900: "#552605",
    },
    gold: {
      50: "#FDF9EC",
      100: "#F9EFC2",
      200: "#F2DE84",
      300: "#EAC94A",
      400: "#D6B32E",
      500: "#B8961F",
      600: "#8F7315",
      700: "#6A550F",
    },
    cream: {
      50: "#FBF6EC",
      100: "#F7EFDD",
      200: "#EFE3C4",
      300: "#E4D2A6",
    },
    ink: {
      50: "#F5EFE6",
      500: "#5B3A1F",
      700: "#3E2712",
      900: "#26160A",
    },
  },

  fonts: {
    heading: "'Cinzel', serif",
    body: "'Poppins', sans-serif",
  },

  radii: {
    sm: "0.5rem",
    md: "0.75rem",
    lg: "1rem",
    xl: "1.5rem",
    pill: "9999px",
  },

  shadows: {
    soft: "0 10px 40px -12px rgba(89, 42, 12, 0.25)",
    lifted: "0 20px 60px -20px rgba(89, 42, 12, 0.35)",
  },
};

export default theme;
