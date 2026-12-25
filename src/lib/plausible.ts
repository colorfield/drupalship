/** Written by Plausible for drupalship.org: it knows the site and where to send. */
const SCRIPT = 'https://plausible.colorfield.dev/js/pa-TRy4EfBitye_zTpNeuhNc.js'
/** Previews and local servers are not counted. */
const HOST = 'www.drupalship.org'

type Event = 'Flight plan completed' | 'Guide opened from plan'

interface Payload {
  /** The address of the page. */
  u: string
  /** Where the visitor comes from. */
  r?: string | null
}

interface Plausible {
  (event: Event, options?: { props: Record<string, string> }): void
  /** What was asked before the script arrived, which it reads then. */
  q?: unknown[]
  o?: { transformRequest: (payload: Payload) => Payload }
}

declare global {
  interface Window {
    plausible?: Plausible
  }
}

/** The address without the plan and the role: they describe the visitor's project. */
export function cleanUrl(address: string): string {
  const url = new URL(address)
  for (const name of [...url.searchParams.keys()])
    if (!/^(utm_.+|ref|source)$/.test(name)) url.searchParams.delete(name)
  url.hash = ''
  return url.href
}

export function transformRequest(payload: Payload): Payload {
  const { u, r } = payload
  return { ...payload, u: cleanUrl(u), r: r?.startsWith(`https://${HOST}/`) ? cleanUrl(r) : r }
}

/** Counts the pages seen, and what the flight plan tells. */
export function count(win: Window): void {
  if (win.location.host !== HOST) return

  const queue: unknown[] = []
  win.plausible = Object.assign((...event: unknown[]) => void queue.push(event), {
    q: queue,
    o: { transformRequest },
  })
  const script = win.document.createElement('script')
  script.async = true
  script.src = SCRIPT
  win.document.head.append(script)

  // Read again each time: the script puts its own function there.
  win.addEventListener('plancompleted', () => win.plausible?.('Flight plan completed'))
  win.addEventListener('planguide', (event) =>
    win.plausible?.('Guide opened from plan', { props: { guide: (event as CustomEvent<string>).detail } }),
  )
}
