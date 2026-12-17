import { useSyncExternalStore } from 'react'
import type { Role } from '../lib/guides'

// The URL holds the plan and <html data-role> holds the role: React only
// reads them. The server knows neither, and draws the example.

const URL_CHANGED = 'planurl'

const subscribeTo =
  (...events: string[]) =>
  (notify: () => void) => {
    events.forEach((name) => window.addEventListener(name, notify))
    return () => events.forEach((name) => window.removeEventListener(name, notify))
  }

const onUrl = subscribeTo('popstate', URL_CHANGED)
const onRole = subscribeTo('rolechange')

export function useSearch(): [string, (search: string) => void] {
  const search = useSyncExternalStore(
    onUrl,
    () => location.search,
    () => '',
  )
  const push = (next: string) => {
    history.pushState(null, '', location.pathname + next + location.hash)
    window.dispatchEvent(new Event(URL_CHANGED))
  }
  return [search, push]
}

export function useRole(): Role {
  return useSyncExternalStore<Role>(
    onRole,
    () => (document.documentElement.dataset.role === 'build' ? 'build' : 'decide'),
    () => 'decide',
  )
}
