/** Public contact points, in the order the dock shows them (by importance). */
export const CONTACT = {
  email: "gustavo.fiorotti8@hotmail.com",
  /** Gustavo's professional number, public on purpose (28/12). His personal one never goes on the site. */
  whatsapp: "https://wa.me/5511981068630",
  linkedin: "https://www.linkedin.com/in/fiorotti",
  x: "https://x.com/gufiorotti",
  github: "https://github.com/gustavofiorotti",
  instagram: "https://www.instagram.com/gufiorotti",
} as const;

/** Social links shown by the dock (after the e-mail) and the ⌘K menu, in this order. */
export const SOCIAL_LINKS = [
  { id: "linkedin", href: CONTACT.linkedin },
  { id: "x", href: CONTACT.x },
  { id: "github", href: CONTACT.github },
  { id: "instagram", href: CONTACT.instagram },
] as const;

export type SocialId = (typeof SOCIAL_LINKS)[number]["id"];
