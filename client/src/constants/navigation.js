/**
 * Primary site navigation.
 * Order here = order in the navbar & mobile menu.
 */

const navigation = [
  { name: "Home", path: "/" },
  { name: "Destinations", path: "/destinations" },
  { name: "Packages", path: "/packages" },
  { name: "Hotels", path: "/hotels" },
  { name: "Gallery", path: "/gallery" },
  { name: "About", path: "/about" },
  { name: "Contact", path: "/contact" },
];

export const authAction = { name: "Login", path: "/login" };
export const primaryAction = { name: "Book Now", path: "/packages" };

export default navigation;