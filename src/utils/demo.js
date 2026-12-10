// Demo mode (Alex, 2026-12-09): a private link (site address + ?demo=<code>)
// lets people try Sensify free. The code is checked server-side at sign-up
// (netlify/functions/demo-signup.js); a bare ?demo with no code does nothing. It hides every price, skips the $399 Stripe
// checkout, and lets them continue at the lab step without results.
// The public site is unchanged for everyone else. ?demo=off turns it off on
// that device. Stored in localStorage so a returning visitor stays in demo.
const KEY = 'sensify_demo'

export function initDemo() {
  try {
    const q = new URLSearchParams(window.location.search)
    if (!q.has('demo')) return
    if (q.get('demo') === 'off') window.localStorage.removeItem(KEY)
    else if ((q.get('demo') || '').length >= 8) window.localStorage.setItem(KEY, q.get('demo'))
    q.delete('demo')
    const rest = q.toString()
    window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : '') + window.location.hash)
  } catch (e) { /* storage blocked: demo just won't stick */ }
}

export function getDemoCode() {
  try { return window.localStorage.getItem(KEY) || '' } catch (e) { return '' }
}

export function isDemo() {
  return getDemoCode().length >= 8
}
