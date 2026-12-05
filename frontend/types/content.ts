export type Card = {
  id: string;
  title: string;
  description: string;
  image: string;
  button: string;
  href: string;
  role?: string;
  company?: string;
  rating?: number;
  isSample?: boolean;
};
export type Section = Card & {
  type: "hero" | "cards" | "text" | "cta" | "testimonials" | "techstack" | "faq";
  module?: string;
  visible: boolean;
  cards: Card[];
};
export type MotionSettings = {
  speed: number;
  intensity: number;
  autoplay: boolean;
};
export type SiteContent = {
  brand: string;
  footer: string;
  sections: Section[];
  motion?: MotionSettings;
  contactEmail?: string;
  social?: { twitter?: string; github?: string; linkedin?: string };
};
