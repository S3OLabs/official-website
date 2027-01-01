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
  videos?: string[];
  autoplay?: boolean;
  secondaryButton?: string;
  secondaryHref?: string;
};
export type SiteContent = {
  contentVersion?: number;
  brand: string;
  footer: string;
  sections: Section[];
  contactEmail?: string;
  contactPhone?: string;
  contactAddress?: string;
  responseTime?: string;
  social?: { twitter?: string; github?: string; linkedin?: string };
};
