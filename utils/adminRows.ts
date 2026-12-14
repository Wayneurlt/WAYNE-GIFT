import { projectImage } from '~/data/projects'
import type { Project } from '~/data/projects'
import type { CollectionKey, Item } from '~/data/adminSchema'

export type RowBadge = { text: string; tone: 'amber' | 'green' | 'blue' | 'violet' | 'slate' | 'red' }
export type Row = { title: string; subtitle: string; badges: RowBadge[]; thumb?: string; href?: string }

const CHANNEL: Record<string, string> = { WHATSAPP: 'WhatsApp', INSTAGRAM: 'Instagram', LIVE_CHAT: 'Website chat' }

function niceDate(iso?: string, month = false) {
  if (!iso) return ''
  const d = new Date(iso + 'T00:00:00Z')
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-GB', { day: month ? undefined : 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

/** What each list row shows, per collection. */
export function adminRow(key: CollectionKey, item: Item): Row {
  switch (key) {
    case 'projects': {
      const badges: RowBadge[] = [{ text: item.category, tone: 'slate' }]
      if (item.featured) badges.unshift({ text: 'Featured', tone: 'amber' })
      if (!item.liveUrl) badges.push({ text: 'No live link', tone: 'red' })
      return {
        title: item.title,
        subtitle: item.liveUrl ? item.liveUrl.replace(/^https?:\/\//, '').replace(/\/$/, '') : item.description,
        badges,
        thumb: item.liveUrl || item.image ? projectImage(item as Project, 0) : undefined,
        href: item.liveUrl
      }
    }
    case 'chatbots': {
      const tone = item.channel === 'WHATSAPP' ? 'green' : item.channel === 'INSTAGRAM' ? 'violet' : 'blue'
      return {
        title: item.name,
        subtitle: [item.phone ? `+${item.phone}` : '', niceDate(item.createdAt, true)].filter(Boolean).join(' · '),
        badges: [{ text: CHANNEL[item.channel] ?? item.channel, tone }]
      }
    }
    case 'testimonials':
      return {
        title: item.name,
        subtitle: `${item.role} — “${String(item.quote).slice(0, 90)}${String(item.quote).length > 90 ? '…' : ''}”`,
        badges: [],
        href: item.url
      }
    case 'experience':
      return { title: item.title, subtitle: `${item.company} · ${item.period}`, badges: [] }
    case 'skills':
      return {
        title: item.title,
        subtitle: (item.items as string[]).join(', '),
        badges: [{ text: `${(item.items as string[]).length} skills`, tone: 'slate' }]
      }
  }
}

export const collectionIcon: Record<CollectionKey, string> = {
  projects: 'layers',
  chatbots: 'chat',
  testimonials: 'quote',
  experience: 'briefcase',
  skills: 'bolt'
}
