import { errorResponse, json, preflight } from '../_shared/http.ts'
import { requireUser, userClient } from '../_shared/server.ts'

const READ_ACTIONS = ['stats', 'users', 'events', 'settings']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'POST') return errorResponse('server_error', 405)

  try {
    await requireUser(req)
  } catch {
    return errorResponse('unauthenticated', 401)
  }

  const supabase = userClient(req)
  const body = await req.json().catch(() => ({}))
  const action = String(body?.action ?? '')

  // The database decides who is an admin: every RPC below re-checks is_admin().
  if (action === 'stats') {
    const { data, error } = await supabase.rpc('admin_stats')
    if (error) return errorResponse('server_error', error.code === '42501' ? 403 : 500)
    return json({ stats: data })
  }

  if (action === 'users') {
    const { data, error } = await supabase.rpc('admin_list_users', { p_limit: Number(body?.limit ?? 50) })
    if (error) return errorResponse('server_error', error.code === '42501' ? 403 : 500)
    return json({ users: data })
  }

  if (action === 'events') {
    const { data, error } = await supabase.rpc('admin_recent_events', { p_limit: Number(body?.limit ?? 50) })
    if (error) return errorResponse('server_error', error.code === '42501' ? 403 : 500)
    return json({ events: data })
  }

  if (action === 'settings') {
    const { data, error } = await supabase.from('app_settings').select('setting_key, setting_value, updated_at')
    if (error) return errorResponse('server_error', error.code === '42501' ? 403 : 500)
    return json({ settings: data })
  }

  if (action === 'set-setting') {
    const key = String(body?.key ?? '')
    const value = body?.value
    if (!key || typeof value !== 'object' || value === null) return errorResponse('invalid_request', 400)
    const { data, error } = await supabase.rpc('admin_set_setting', { p_key: key, p_value: value })
    if (error) return errorResponse('server_error', error.code === '42501' ? 403 : 500)
    return json({ key, value: data })
  }

  if (!READ_ACTIONS.includes(action)) return errorResponse('invalid_request', 400)
  return errorResponse('invalid_request', 400)
})
