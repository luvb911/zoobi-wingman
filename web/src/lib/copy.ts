/** Every line of product copy lives here so the tone stays consistent. */
export const COPY = {
  tagline: 'Never Fumble the Conversation.',
  description:
    'Your AI wingman for better replies, smoother flirting and conversations that actually flow.',
  ctaPrimary: 'Try ZOOBI',
  ctaSecondary: 'See How It Works',
  welcomeTitle: 'Your wingman just arrived. 👀',
  welcomeSub: 'Better replies. Less awkwardness. Zero conversation fumbles.',
  paywall: {
    title: 'Wanna unlock your full rizz? 👀',
    body: 'Manual chat generation is a Premium feature. Upgrade to unlock your full AI wingman.',
    benefits: ['Manual chat generation', 'More screenshot analyses', 'More pickup lines', 'Advanced AI features'],
    primary: 'Unlock Premium',
    secondary: 'Maybe Later',
  },
  limits: {
    screenshot: "You've used all your free rizz today 💀",
    pickup: 'Out of pickup lines? 💀',
    manual: 'Wanna unlock your full rizz? 👀',
  },
  nudge: {
    upload: 'Drop a screenshot. Let me cook.',
    thinking: 'Let me cook…',
    copied: 'That’s actually smooth. Copied.',
    empty: 'Bro, don’t fumble this 💀',
    responsible: 'Rizz responsibly.',
  },
  disclaimers: {
    noAutoSend: 'ZOOBI never sends anything for you. You pick the reply, you send it.',
    privacy: 'Screenshots are read in memory to write the reply and are not stored.',
    adults: 'For adults 18+. No guaranteed romantic success, obviously.',
  },
} as const

/**
 * Premium is sold by hand over WhatsApp, not by a card rail. The buyer pays,
 * gets a one-use coupon, and redeems it in the app. One coupon = one period,
 * no auto-renew, so nobody is ever silently charged again.
 */
export const WHATSAPP_NUMBER = '9779815448231'
export const WHATSAPP_DISPLAY = '+977 981-544-8231'

export function whatsappLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

export const COUPON_COPY = {
  title: 'Paid on WhatsApp? Put your code here.',
  hint: 'One coupon = one Premium period. No card, no auto-renew.',
  button: 'Redeem coupon',
  placeholder: 'ZOOBI-XXXXX-XXXXX',
} as const

export const VIBE_META = [
  { id: 'roast', label: 'Roast', emoji: '😈' },
  { id: 'funny', label: 'Funny', emoji: '💀' },
  { id: 'flirty', label: 'Flirty', emoji: '😏' },
  { id: 'cute', label: 'Cute', emoji: '🥹' },
  { id: 'confident', label: 'Confident', emoji: '🔥' },
] as const

export const LANGUAGE_META = [
  { id: 'nepanglish', label: 'Nepali + English Text', native: 'नेपाली + English Text', short: 'Nepanglish' },
  { id: 'hindi_english', label: 'Hindi + English Text', native: 'हिन्दी + English Text', short: 'Hindi-English' },
  { id: 'maithili_english', label: 'Maithili + English Text', native: 'मैथिली + English Text', short: 'Maithili-English' },
] as const

export const PICKUP_CATEGORIES = [
  { id: 'funny', label: 'Funny', emoji: '💀' },
  { id: 'flirty', label: 'Flirty', emoji: '😏' },
  { id: 'cute', label: 'Cute', emoji: '🥹' },
  { id: 'bold', label: 'Bold', emoji: '🔥' },
  { id: 'smooth', label: 'Smooth', emoji: '🫧' },
  { id: 'instagram', label: 'Instagram DM', emoji: '📸' },
] as const
