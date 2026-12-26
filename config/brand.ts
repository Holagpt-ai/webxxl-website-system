/**
 * Single source of truth for the public brand. Every component, copy file and
 * metadata builder reads from here so the name, domain, email and phone cannot drift.
 */
export const BRAND = {
  name: 'Webstar',
  /** Uppercase form used in eyebrow labels. */
  nameUpper: 'WEBSTAR',
  domain: 'webstar.website',
  url: 'https://webstar.website',
  email: 'hello@webstar.website',
  phone: {
    display: '(239) 205-0449',
    href: 'tel:+12392050449',
    e164: '+12392050449',
  },
} as const
