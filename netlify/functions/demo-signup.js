// Demo sign-up door (Alex, 2026-12-09).
// The database refuses new accounts whose email is not in paid_sessions
// (PAYMENT_GATE_MIGRATION.sql). People on the private demo link have not paid,
// so before their sign-up the client calls this with { email, code }. If the
// code matches the demo code (only its SHA-256 lives here; the code itself is
// only in the link Alex shares), the email is recorded in paid_sessions as a
// $0 'demo_' row and the normal sign-up then goes through.
// To change the code: set DEMO_CODE_SHA256 in Netlify env (overrides the
// constant below). To turn demo sign-ups off: set DEMO_SIGNUPS=off.

const crypto = require('crypto')
const { createClient } = require('@supabase/supabase-js')

const DEFAULT_HASH = '3b3b00cedaf5dd805f1702afe371752f77976956dd85dd389a34ab6f6bb280ce'

const json = (statusCode, obj) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) })

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { ok: false, error: 'Method not allowed' })
  if ((process.env.DEMO_SIGNUPS || '').toLowerCase() === 'off') return json(403, { ok: false, error: 'Demo sign-ups are closed right now.' })

  let body = {}
  try { body = JSON.parse(event.body || '{}') } catch (e) {}
  const email = String(body.email || '').trim().toLowerCase()
  const code = String(body.code || '').trim()
  const password = String(body.password || '')
  const full_name = String(body.full_name || '').trim().slice(0, 80)

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json(400, { ok: false, error: 'Please enter a valid email.' })

  if (password.length < 8) return json(400, { ok: false, error: 'Please use a password of at least 8 characters.' })

  const want = (process.env.DEMO_CODE_SHA256 || DEFAULT_HASH).toLowerCase()
  const got = crypto.createHash('sha256').update(code).digest('hex')
  if (!code || got.length !== want.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want))) {
    return json(403, { ok: false, error: 'This demo link is not valid anymore. Ask for a new one.' })
  }

  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)
    const { data: existing, error: e1 } = await supabase.from('paid_sessions').select('session_id').eq('email', email).limit(1)
    if (e1) throw e1
    if (!existing || existing.length === 0) {
      const { error: e2 } = await supabase.from('paid_sessions').insert({ session_id: 'demo_' + crypto.randomUUID(), email, amount: 0 })
      if (e2) throw e2
    }
    const { data, error: e3 } = await supabase.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } })
    if (e3) {
      if (/already|registered|exists/i.test(e3.message)) return json(409, { ok: false, error: 'An account with this email already exists. Sign in instead.' })
      throw e3
    }
    // Same bare profile row Signup.js writes; intake upserts it again later.
    await supabase.from('profiles').upsert({ id: data.user.id, full_name, email, program_phase: 'awaiting_results', created_at: new Date().toISOString() })
    return json(200, { ok: true })
  } catch (e) {
    console.error('demo-signup failed:', e.message)
    return json(500, { ok: false, error: 'Could not set up your demo account. Please try again in a minute.' })
  }
}
