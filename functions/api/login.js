import { json, requireAdmin } from './_lib.js';

// POST /api/login — cek password admin (header x-admin-password).
export async function onRequestPost({ request, env }) {
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  return json({ ok: true });
}
