export interface Stat {
  value: string
  label: string
}

export interface Card {
  eyebrow: string
  title: string
  accent: string | null
  subtitle: string | null
  stats: Stat[]
  avatar: string | null
  meter: { lit: number; caption: string } | null
  title_for_page: string
}

const compact = new Intl.NumberFormat('en', { maximumFractionDigits: 0 })
const day = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const dayYear = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

const TIER = { verified: 'Verified on-chain', likely: 'Code only', possible: 'Possible' } as const
const AWARD = { first: '1st place', 'runner-up': 'Runner-up' } as const

async function get<T>(api: string, path: string): Promise<T | null> {
  try {
    const response = await fetch(`${api}/api${path}`)
    return response.ok ? ((await response.json()) as T) : null
  } catch {
    return null
  }
}

const plural = (count: number, word: string) => (count === 1 ? word : `${word}s`)

function range(start: string, end: string) {
  const [a, b] = [new Date(start), new Date(end)]
  if (a.toDateString() === b.toDateString()) return dayYear.format(a)
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear()
  return `${sameYear ? day.format(a) : dayYear.format(a)} to ${dayYear.format(b)}`
}

function clip(text: string | null, length: number) {
  if (!text) return null
  const sentence = /^.+?[.!?](?=\s|$)/.exec(text)?.[0]
  if (sentence && sentence.length <= length) return sentence
  return text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text
}

const EVENT = { name: 'HackMeridian', year: '2026' }
const EVENT_NAME = `${EVENT.name} ${EVENT.year}`
const SUBTITLE = 'Every project matched to the contracts, accounts and commits behind it.'

const LANDING: Card = {
  eyebrow: 'HackProof',
  title: EVENT.name,
  accent: EVENT.year,
  subtitle: SUBTITLE,
  stats: [],
  avatar: null,
  meter: null,
  title_for_page: `${EVENT_NAME} on HackProof`,
}

interface Stats {
  projects: number
  verified_projects: number
  contracts: number
  contributors: number
}

async function event(api: string, page: string): Promise<Card> {
  const [stats, window] = await Promise.all([
    get<Stats>(api, '/stats'),
    get<{ start: string; end: string }>(api, '/window'),
  ])
  const wrapped = page === 'wrapped'
  const card: Card = {
    ...LANDING,
    eyebrow: window ? range(window.start, window.end) : LANDING.eyebrow,
    title: wrapped ? EVENT_NAME : EVENT.name,
    accent: wrapped ? 'Wrapped' : EVENT.year,
    title_for_page: wrapped ? `${EVENT_NAME} Wrapped on HackProof` : LANDING.title_for_page,
  }
  if (!stats) return card
  return {
    ...card,
    stats: [
      { value: compact.format(stats.projects), label: 'projects' },
      { value: compact.format(stats.verified_projects), label: 'verified on-chain' },
      { value: compact.format(stats.contracts), label: 'linked contracts' },
      { value: compact.format(stats.contributors), label: 'contributors' },
    ],
    meter: {
      lit: stats.projects ? stats.verified_projects / stats.projects : 0,
      caption: `${compact.format(stats.verified_projects)} of ${compact.format(stats.projects)} projects verified on-chain`,
    },
  }
}

interface ProjectDetail {
  project: {
    tier: keyof typeof TIER
    contracts: number
    award: keyof typeof AWARD | null
    description: string | null
    owner_avatar: string | null
    language: string | null
  }
}

async function project(api: string, projectId: string): Promise<Card> {
  const detail = await get<ProjectDetail>(api, `/projects/${projectId}`)
  if (!detail) return event(api, '')
  const item = detail.project
  const name = projectId.replace(/^repo:/, '')
  return {
    eyebrow: [EVENT_NAME, item.award ? AWARD[item.award] : null].filter(Boolean).join('  ·  '),
    title: name,
    accent: null,
    subtitle: clip(item.description, 150),
    stats: [
      { value: TIER[item.tier], label: 'evidence' },
      { value: compact.format(item.contracts), label: plural(item.contracts, 'contract') },
      ...(item.language ? [{ value: item.language, label: 'language' }] : []),
    ],
    avatar: item.owner_avatar,
    meter: null,
    title_for_page: `${name} at ${EVENT_NAME}`,
  }
}

interface Person {
  login: string
  avatar_url: string | null
  contributions: number
  projects: unknown[]
}

async function contributor(api: string, login: string): Promise<Card> {
  const person = await get<Person>(api, `/contributors/${encodeURIComponent(login)}`)
  if (!person) return event(api, '')
  return {
    eyebrow: `${EVENT_NAME}  ·  Contributor`,
    title: person.login,
    accent: null,
    subtitle: `Everything this builder shipped at ${EVENT_NAME}.`,
    stats: [
      {
        value: compact.format(person.projects.length),
        label: plural(person.projects.length, 'project'),
      },
      {
        value: compact.format(person.contributions),
        label: plural(person.contributions, 'commit'),
      },
    ],
    avatar: person.avatar_url,
    meter: null,
    title_for_page: `${person.login} at ${EVENT_NAME}`,
  }
}

interface Account {
  projects: unknown[]
  contracts: unknown[]
}

async function account(api: string, address: string): Promise<Card> {
  const found = await get<Account>(api, `/builders/${encodeURIComponent(address)}`)
  if (!found) return event(api, '')
  const name = `${address.slice(0, 6)}…${address.slice(-6)}`
  return {
    eyebrow: `${EVENT_NAME}  ·  Testnet account`,
    title: name,
    accent: null,
    subtitle: 'What this account did on Stellar testnet during the hack window.',
    stats: [
      {
        value: compact.format(found.projects.length),
        label: plural(found.projects.length, 'project'),
      },
      {
        value: compact.format(found.contracts.length),
        label: plural(found.contracts.length, 'contract'),
      },
    ],
    avatar: null,
    meter: null,
    title_for_page: `${name} at ${EVENT_NAME}`,
  }
}

interface Integration {
  slug: string
  name: string
  category: string
  projects: number
}

async function integration(api: string, slug: string): Promise<Card> {
  const [list, stats] = await Promise.all([
    get<Integration[]>(api, '/integrations'),
    get<Stats>(api, '/stats'),
  ])
  const found = (list ?? []).find((item) => item.slug === slug)
  if (!found) return event(api, '')
  const total = stats?.projects ?? 0
  return {
    eyebrow: `Integration  ·  ${found.category}`,
    title: found.name,
    accent: null,
    subtitle: `Which ${EVENT_NAME} projects use it, and how, checked against the chain.`,
    stats: [{ value: compact.format(found.projects), label: 'projects using it' }],
    avatar: null,
    meter: total
      ? {
          lit: Math.min(1, found.projects / total),
          caption: `${compact.format(found.projects)} of ${compact.format(total)} projects use it`,
        }
      : null,
    title_for_page: `${found.name} at ${EVENT_NAME}`,
  }
}

export async function describe(api: string, path: string): Promise<Card> {
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent)
  const [first, second] = parts
  if (first === 'wrapped') return event(api, first)
  if (first === 'project' && second) return project(api, parts.slice(1).join('/'))
  if (first === 'contributor' && second) return contributor(api, second)
  if (first === 'builder' && second) return account(api, second)
  if (first === 'integration' && second) return integration(api, second)
  return event(api, '')
}

export function descriptionOf(card: Card) {
  return (
    card.subtitle ??
    card.stats.map((stat) => `${stat.value} ${stat.label}`).join(', ') ??
    LANDING.subtitle ??
    ''
  )
}
