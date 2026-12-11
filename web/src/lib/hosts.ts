/**
 * Two addresses, on purpose.
 *
 *   https://zoobi-wingman.vercel.app  → the public product: landing, pricing, the app
 *   https://zoobi-admin.vercel.app    → only the admin panel, nothing else
 *
 * Same deployment, different host. The panel is still protected by the admin
 * role (RLS + is_admin()) and the password gate; the split is so nobody lands
 * in admin by accident and so the admin URL can be kept private.
 */
export const ADMIN_HOST = 'zoobi-admin.vercel.app'
export const PUBLIC_SITE_URL = 'https://zoobi-wingman.vercel.app'

const hostname = typeof window === 'undefined' ? '' : window.location.hostname

/** True on zoobi-admin.vercel.app and on any preview alias of it. */
export const IS_ADMIN_HOST = hostname === ADMIN_HOST || hostname.startsWith('zoobi-admin.')

/** localhost and 127.0.0.1 keep the panel local, so development never bounces to production. */
export const IS_LOCAL_HOST = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === ''

export function adminPanelUrl(): string {
  return `https://${ADMIN_HOST}/`
}
