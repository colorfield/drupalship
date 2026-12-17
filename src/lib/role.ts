import type { Role } from './guides'

const KEY = 'role'
const isRole = (value: unknown): value is Role => value === 'decide' || value === 'build'

/** The role of the page: the URL first, then the visitor's last choice. */
export function readRole(search: string, store: () => Storage): Role {
  const fromUrl = new URLSearchParams(search).get('role')
  if (isRole(fromUrl)) return fromUrl
  try {
    const stored = store().getItem(KEY)
    return isRole(stored) ? stored : 'decide'
  } catch {
    return 'decide' // storage blocked
  }
}

/** Puts role in a query string and leaves everything else as it is written. */
function withRole(search: string, role: Role): string {
  const rest = search
    .replace(/^\?/, '')
    .split('&')
    .filter((part) => part && !part.startsWith('role='))
  return `?${[...rest, `role=${role}`].join('&')}`
}

export function applyRole(role: Role, win: Window): void {
  win.document.documentElement.dataset.role = role
  try {
    win.localStorage.setItem(KEY, role)
  } catch {
    // storage blocked: the choice lasts as long as the page
  }
  const { pathname, search, hash } = win.location
  win.history.replaceState(win.history.state, '', pathname + withRole(search, role) + hash)
  win.dispatchEvent(new CustomEvent('rolechange', { detail: role }))
}
