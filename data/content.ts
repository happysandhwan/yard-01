/**
 * Portline homepage content and media.
 * Copy and media live here so sections stay presentational and cinematic
 * assets (video / image sequences) can be swapped in without touching layout.
 */
import heroShip from "@/public/images/hero/cargo-ship.webp";
import heroShipMobile from "@/public/images/hero/cargo-ship-mobile.webp";
import craneContainer from "@/public/images/services/crane-container.webp";
import yardAerial from "@/public/images/infrastructure/shipping-yard-aerial.webp";
import containerTruck from "@/public/images/transport/container-truck.webp";
import type { CinematicMediaProps } from "@/components/portline/animation/CinematicMedia";

export type NavItem = { label: string; href: string };

export const NAV: NavItem[] = [
  { label: "About", href: "#about" },
  { label: "Services", href: "#services" },
  { label: "Network", href: "#network" },
];

export const CONTACT = { label: "Get in touch", href: "#contact" };

export const HERO = {
  lines: ["Moving the", "world"],
  scrollLabel: "Scroll to explore",
  media: {
    type: "image",
    src: heroShip,
    mobileSrc: heroShipMobile,
    alt: "A loaded container ship ploughs through the sea towards the camera, white spray breaking at its bow.",
    objectPosition: "60% 58%",
    mobileObjectPosition: "9% 50%",
    preload: true,
  } satisfies CinematicMediaProps,
};

export const ABOUT = {
  label: "01 / About",
  lines: ["Beyond", "borders."],
  body: "We connect ports and cities around the world with reliable, efficient and responsible container shipping.",
};

export const SERVICES = {
  lines: ["Seamless", "logistics."],
  items: [
    { label: "Ocean freight", href: "#services" },
    { label: "Warehousing", href: "#services" },
    { label: "Road transport", href: "#transport" },
  ],
  media: {
    type: "image",
    src: craneContainer,
    alt: "An orange shipping container hangs from a yellow crane spreader on steel cables inside a quay crane.",
    objectPosition: "94% 50%",
    mobileObjectPosition: "60% 62%",
  } satisfies CinematicMediaProps,
};

export const INFRASTRUCTURE = {
  lines: ["Built", "for", "scale."],
  media: {
    type: "image",
    src: yardAerial,
    alt: "Top-down drone view of a container terminal: rows of orange, navy and grey containers either side of a dark central road.",
    objectPosition: "50% 50%",
  } satisfies CinematicMediaProps,
};

export const TRANSPORT = {
  lines: ["Every mile,", "accounted for."],
  cta: { label: "Discover our services", href: "#services" },
  media: {
    type: "image",
    src: containerTruck,
    alt: "A white European truck hauling a shipping container along an open road under a clear blue sky.",
    objectPosition: "28% 60%",
    mobileObjectPosition: "34% 60%",
  } satisfies CinematicMediaProps,
};

export const FOOTER = {
  lines: ["Let’s move", "forward."],
  ctaLabel: "Start a conversation with Portline",
  email: "hello@portline.example",
  links: [...NAV, { label: "Contact", href: "#contact" }],
  legal: "© 2026 Portline",
};

/** Photography credits — all images used under the Unsplash License. */
export const PHOTO_CREDITS = [
  { file: "hero/cargo-ship.webp", unsplashId: "photo-1692969094159-c2941ce80c4e" },
  { file: "services/crane-container.webp", unsplashId: "photo-1784913104909-889905d83694" },
  { file: "infrastructure/shipping-yard-aerial.webp", unsplashId: "photo-1494412685616-a5d310fbb07d", photographer: "CHUTTERSNAP" },
  { file: "transport/container-truck.webp", unsplashId: "photo-1601584115197-04ecc0da31d7" },
];
