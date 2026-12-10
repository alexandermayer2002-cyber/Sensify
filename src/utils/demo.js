// Demo mode (Alex, 2026-12-09): a private link (site address + ?demo) lets
// people try Sensify free. It hides every price, skips the $399 Stripe
// checkout, and lets them continue at the lab step without results.
// The public site is unchanged for everyone else. ?demo=off turns it off on
// that device. Stored in localStorage so a returning visitor stays in demo.
const KEY = 'sensify_demo'

export function initDemo() {
  try {
    const q = new URLSearchParams(window.location.search)
    if (!q.has('demo')) return
    if (q.get('demo') === 'off') window.localStorage.removeItem(KEY)
    else window.localStorage.setItem(KEY, '1')
    q.delete('demo')
    const rest = q.toString()
    window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : '') + window.location.hash)
  } catch (e) { /* storage blocked: demo just won't stick */ }
}

export function isDemo() {
  try { return window.localStorage.getItem(KEY) === '1' } catch (e) { return false }
}
