import { errorResponse, json, preflight } from '../_shared/http.ts'
import { recordEvent, requireUser, serviceClient } from '../_shared/server.ts'

/** Account deletion: the auth user is removed, and every table cascades from profiles. */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'POST') return errorResponse('server_error', 405)

  let user
  try {
    user = await requireUser(req)
  } catch {
    return errorResponse('unauthenticated', 401)
  }

  const body = await req.json().catch(() => ({}))
  if (body?.confirm !== 'DELETE') return errorResponse('invalid_request', 400)

  const service = serviceClient()
  const { error } = await service.auth.admin.deleteUser(user.id)
  if (error) {
    await recordEvent('error', 'account-delete', error.message, { userId: user.id })
    return errorResponse('server_error', 500)
  }
  await recordEvent('info', 'account-delete', 'account deleted', { userId: user.id })
  return json({ deleted: true })
})
