// One description of every editable collection. The admin dashboard builds its
// forms from this, and the server validates every save against the same rules,
// so the two can never disagree about what is allowed.
//
// This file is plain TypeScript with no framework imports, so it runs in the
// browser and on the server.

export type FieldKind =
  | 'text'
  | 'longtext'
  | 'select'
  | 'tags'
  | 'lines'
  | 'url'
  | 'image'
  | 'bool'
  | 'date'
  | 'phone'

export type Field = {
  key: string
  label: string
  kind: FieldKind
  required?: boolean
  /** Max characters (for tags/lines: per item). */
  max?: number
  /** Max number of items for tags/lines. */
  maxItems?: number
  options?: { value: string; label: string }[]
  placeholder?: string
  help?: string
  /** Show on half the form width on wide screens. */
  half?: boolean
  /** Only used when another field has a given value. */
  showIf?: { key: string; equals: string }
}

export type CollectionKey = 'projects' | 'chatbots' | 'testimonials' | 'experience' | 'skills'

export type CollectionDef = {
  key: CollectionKey
  label: string
  singular: string
  description: string
  /** File that stores it, relative to the project root. */
  file: string
  /** If the file is an object, the key that holds the list. Otherwise the file IS the list. */
  root?: string
  fields: Field[]
  maxItems: number
  uniqueBy?: string
  /** Opaque keys kept as they are (never shown). */
  preserve?: string[]
  generateId?: boolean
  addAtTop: boolean
  searchKeys: string[]
  /** A select field the list can be filtered by. */
  filterField?: string
  /** A boolean field the list can be filtered by. */
  boolFilter?: { key: string; label: string }
  /** A date field the list can be sorted by (newest first). */
  sortDate?: string
  /** Key order in the saved JSON, so saving doesn't reshuffle the files. */
  order?: string[]
}

export type Item = Record<string, any>

const CATEGORY = [
  { value: 'Website', label: 'Website' },
  { value: 'Web App', label: 'Web App' },
  { value: 'Mobile App', label: 'Mobile App' }
]

const CHANNEL = [
  { value: 'WHATSAPP', label: 'WhatsApp' },
  { value: 'INSTAGRAM', label: 'Instagram' },
  { value: 'LIVE_CHAT', label: 'Website chat' }
]

export const COLLECTIONS: CollectionDef[] = [
  {
    key: 'projects',
    label: 'Projects',
    singular: 'project',
    description: 'Websites, web apps and mobile apps. Featured ones appear on the home page.',
    file: 'data/projects.json',
    maxItems: 300,
    order: ['title', 'description', 'role', 'highlights', 'category', 'tags', 'image', 'liveUrl', 'codeUrl', 'featured'],
    uniqueBy: 'title',
    addAtTop: true,
    searchKeys: ['title', 'description', 'tags', 'liveUrl', 'role'],
    filterField: 'category',
    boolFilter: { key: 'featured', label: 'Featured' },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true, max: 120, half: true },
      { key: 'category', label: 'Type', kind: 'select', required: true, options: CATEGORY, half: true },
      { key: 'description', label: 'Description', kind: 'longtext', required: true, max: 1000, help: 'One or two sentences on what it is and who it is for.' },
      { key: 'liveUrl', label: 'Live link', kind: 'url', half: true, placeholder: 'https://', help: 'A screenshot is generated from this automatically.' },
      { key: 'codeUrl', label: 'Code link', kind: 'url', half: true, placeholder: 'https://github.com/…' },
      { key: 'tags', label: 'Tags', kind: 'tags', max: 40, maxItems: 12, help: 'Press Enter or comma after each tag.' },
      { key: 'role', label: 'Your role', kind: 'text', max: 120, placeholder: 'Full-Stack Developer' },
      { key: 'highlights', label: 'Highlights', kind: 'lines', max: 300, maxItems: 6, help: 'Optional. One per line: what you built, a hard problem you solved, the outcome.' },
      { key: 'image', label: 'Custom image', kind: 'image', placeholder: 'Leave empty to use an automatic screenshot', help: 'A full link, or a file in /public such as /projects/shot.png.' },
      { key: 'featured', label: 'Feature on the home page', kind: 'bool' }
    ]
  },
  {
    key: 'chatbots',
    label: 'Chatbots',
    singular: 'chatbot',
    description: 'WhatsApp, Instagram and website chatbots shown on the Chatbots page.',
    file: 'data/chatbots.json',
    root: 'bots',
    maxItems: 500,
    order: ['id', 'name', 'channel', 'createdAt', 'projectId', 'phone'],
    preserve: ['projectId'],
    generateId: true,
    addAtTop: true,
    searchKeys: ['name', 'phone'],
    filterField: 'channel',
    sortDate: 'createdAt',
    fields: [
      { key: 'name', label: 'Name', kind: 'text', required: true, max: 120 },
      { key: 'channel', label: 'Channel', kind: 'select', required: true, options: CHANNEL, half: true },
      { key: 'createdAt', label: 'Built on', kind: 'date', required: true, half: true },
      {
        key: 'phone',
        label: 'WhatsApp number',
        kind: 'phone',
        placeholder: '254712345678',
        help: 'Digits only, with the country code and no +. Visitors can tap it to open the chat.',
        showIf: { key: 'channel', equals: 'WHATSAPP' }
      }
    ]
  },
  {
    key: 'testimonials',
    label: 'Testimonials',
    singular: 'testimonial',
    description: 'Kind words from clients. The section only appears on the site when there is at least one.',
    file: 'data/testimonials.json',
    maxItems: 50,
    addAtTop: true,
    searchKeys: ['quote', 'name', 'role'],
    fields: [
      { key: 'quote', label: 'Quote', kind: 'longtext', required: true, max: 600, help: 'Use their real words, or wording they have approved.' },
      { key: 'name', label: 'Name', kind: 'text', required: true, max: 80, half: true },
      { key: 'role', label: 'Role or company', kind: 'text', required: true, max: 120, half: true },
      { key: 'url', label: 'Link', kind: 'url', placeholder: 'https:// (the project you built for them)' }
    ]
  },
  {
    key: 'experience',
    label: 'Experience',
    singular: 'role',
    description: 'Your work history, most recent first.',
    file: 'data/experience.json',
    maxItems: 40,
    order: ['period', 'title', 'company', 'highlights'],
    addAtTop: true,
    searchKeys: ['title', 'company', 'period'],
    fields: [
      { key: 'title', label: 'Job title', kind: 'text', required: true, max: 120, half: true },
      { key: 'company', label: 'Company', kind: 'text', required: true, max: 120, half: true },
      { key: 'period', label: 'Period', kind: 'text', required: true, max: 60, placeholder: 'Sept 2024 to Present' },
      { key: 'highlights', label: 'Highlights', kind: 'lines', max: 300, maxItems: 6, help: 'Optional. One per line.' }
    ]
  },
  {
    key: 'skills',
    label: 'Skills',
    singular: 'skill group',
    description: 'Groups of languages, frameworks and tools.',
    file: 'data/skills.json',
    maxItems: 20,
    uniqueBy: 'title',
    addAtTop: false,
    searchKeys: ['title', 'items'],
    fields: [
      { key: 'title', label: 'Group name', kind: 'text', required: true, max: 60, placeholder: 'Frontend' },
      { key: 'items', label: 'Skills', kind: 'tags', required: true, max: 40, maxItems: 40, help: 'Press Enter or comma after each one.' }
    ]
  }
]

export function getCollection(key: string): CollectionDef | undefined {
  return COLLECTIONS.find((c) => c.key === key)
}

// ---------------------------------------------------------------- validation

export function toList(value: unknown, mode: 'tags' | 'lines'): string[] {
  const parts = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(mode === 'tags' ? ',' : /\r?\n/)
      : []
  return parts.map((p) => (typeof p === 'string' ? p.trim() : '')).filter(Boolean)
}

export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

export function newId(): string {
  const bytes = new Uint8Array(12)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(value + 'T00:00:00Z')
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

export type ItemResult = { value: Item; errors: Record<string, string> }

/** Cleans one item. Unknown keys are dropped; problems come back per field. */
export function validateItem(def: CollectionDef, raw: Item): ItemResult {
  const errors: Record<string, string> = {}
  const value: Item = {}
  const src = raw ?? {}

  for (const f of def.fields) {
    if (f.showIf && String(src[f.showIf.key] ?? '') !== f.showIf.equals) continue
    const input = src[f.key]
    const fail = (message: string) => {
      errors[f.key] = message
    }

    switch (f.kind) {
      case 'text':
      case 'longtext': {
        const v = typeof input === 'string' ? input.trim() : ''
        if (!v) {
          if (f.required) fail(`${f.label} is required.`)
          break
        }
        if (f.max && v.length > f.max) {
          fail(`${f.label} must be ${f.max} characters or fewer.`)
          break
        }
        value[f.key] = v
        break
      }
      case 'select': {
        const v = typeof input === 'string' ? input : ''
        if (!v) {
          if (f.required) fail(`Pick a ${f.label.toLowerCase()}.`)
          break
        }
        if (!f.options?.some((o) => o.value === v)) fail(`${f.label} is not a valid choice.`)
        else value[f.key] = v
        break
      }
      case 'tags':
      case 'lines': {
        const list = toList(input, f.kind)
        // Tags are always saved as a list (even empty) because the site expects one.
        if (!list.length && f.kind === 'tags' && !f.required) value[f.key] = []
        if (!list.length) {
          if (f.required) fail(`Add at least one ${f.label.toLowerCase().replace(/s$/, '')}.`)
          break
        }
        if (f.maxItems && list.length > f.maxItems) {
          fail(`${f.label}: at most ${f.maxItems} entries.`)
          break
        }
        const long = f.max ? list.find((x) => x.length > f.max!) : undefined
        if (long) {
          fail(`${f.label}: each entry must be ${f.max} characters or fewer.`)
          break
        }
        value[f.key] = list
        break
      }
      case 'url': {
        const v = typeof input === 'string' ? input.trim() : ''
        if (!v) {
          if (f.required) fail(`${f.label} is required.`)
          break
        }
        if (v.length > 500 || !isHttpUrl(v)) fail(`${f.label} must be a full link starting with http:// or https://`)
        else value[f.key] = new URL(v).toString()
        break
      }
      case 'image': {
        const v = typeof input === 'string' ? input.trim() : ''
        if (!v) break
        if (v.length > 500) fail(`${f.label} is too long.`)
        else if (v.startsWith('/') && !v.startsWith('//')) value[f.key] = v
        else if (isHttpUrl(v)) value[f.key] = new URL(v).toString()
        else fail(`${f.label} must be a full link or a path starting with /`)
        break
      }
      case 'bool': {
        if (input === true) value[f.key] = true
        break
      }
      case 'date': {
        const v = typeof input === 'string' ? input.trim() : ''
        if (!v) {
          if (f.required) fail(`${f.label} is required.`)
          break
        }
        if (!validDate(v)) fail(`${f.label} must be a valid date.`)
        else value[f.key] = v
        break
      }
      case 'phone': {
        const digits = typeof input === 'string' ? input.replace(/[\s+\-()]/g, '') : ''
        if (!digits) {
          if (f.required) fail(`${f.label} is required.`)
          break
        }
        if (!/^\d{7,15}$/.test(digits)) fail(`${f.label} must be 7 to 15 digits, country code first (e.g. 254712345678).`)
        else value[f.key] = digits
        break
      }
    }
  }

  if (def.generateId) {
    const id = typeof src.id === 'string' && /^[\w-]{1,64}$/.test(src.id) ? src.id : newId()
    return { value: inOrder(def, { id, ...value, ...keepOpaque(def, src) }), errors }
  }
  return { value: inOrder(def, { ...value, ...keepOpaque(def, src) }), errors }
}

function inOrder(def: CollectionDef, obj: Item): Item {
  if (!def.order) return obj
  const out: Item = {}
  for (const k of def.order) if (k in obj) out[k] = obj[k]
  for (const k of Object.keys(obj)) if (!(k in out)) out[k] = obj[k]
  return out
}

function keepOpaque(def: CollectionDef, src: Item): Item {
  const out: Item = {}
  for (const key of def.preserve ?? []) {
    const v = src[key]
    out[key] = typeof v === 'string' || v === null ? v : null
  }
  return out
}

export type CollectionError = { index: number; field: string; message: string }

/** Cleans a whole list. Returns the clean list and every problem found. */
export function validateCollection(def: CollectionDef, items: unknown): { value: Item[]; errors: CollectionError[] } {
  const errors: CollectionError[] = []
  if (!Array.isArray(items)) return { value: [], errors: [{ index: -1, field: '', message: 'Expected a list.' }] }
  if (items.length > def.maxItems) {
    return { value: [], errors: [{ index: -1, field: '', message: `Too many entries (limit ${def.maxItems}).` }] }
  }

  const seen = new Map<string, number>()
  const value = items.map((raw, index) => {
    const res = validateItem(def, raw as Item)
    for (const [field, message] of Object.entries(res.errors)) errors.push({ index, field, message })
    if (def.uniqueBy) {
      const v = res.value[def.uniqueBy]
      const k = typeof v === 'string' ? v.toLowerCase() : ''
      if (k) {
        if (seen.has(k)) errors.push({ index, field: def.uniqueBy, message: `"${v}" is already used by another ${def.singular}.` })
        seen.set(k, index)
      }
    }
    return res.value
  })
  return { value, errors }
}
