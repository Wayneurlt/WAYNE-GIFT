// Project list: see data/projects.json (managed from the /admin dashboard).
//
// Screenshots are automatic: set `liveUrl` to the real site and a preview
// image is generated from it for you (via a free screenshot service), so
// there's no need to capture or upload one yourself. Only set `image`
// explicitly if you want to override that (e.g. a mobile app with no live
// URL, or a custom shot).
export type Project = {
  title: string
  description: string
  // Your role on this project, e.g. "Lead Frontend Engineer" or "Solo Full-Stack Developer".
  role?: string
  // 2-3 short bullets on what YOU built/decided, a specific technical challenge you solved,
  // and the outcome. This is what turns a project card into evidence of your work, not
  // just a description of the product. Leave unset until you have the real specifics.
  highlights?: string[]
  category: 'Website' | 'Web App' | 'Mobile App'
  tags: string[]
  image?: string
  liveUrl?: string
  codeUrl?: string
  // Featured projects appear on the home page; everything is listed on /work.
  featured?: boolean
}

import projectData from './projects.json'

// The project list lives in data/projects.json and is managed from the /admin
// dashboard. You can also edit that file by hand.
export const projects: Project[] = projectData as Project[]

export const categories = ['All', 'Website', 'Web App', 'Mobile App'] as const

const PLACEHOLDER_COLORS = ['6366f1', '8b5cf6', 'ec4899', '22d3ee']

function isRealUrl(url?: string): url is string {
  return !!url && /^https?:\/\//i.test(url)
}

// A free, keyless screenshot service (WordPress's mShots). The first request
// for a given URL can return a "capturing…" placeholder for a few seconds
// while it renders the page, then serves the real screenshot on subsequent loads.
function screenshotUrl(url: string, width = 800) {
  return `https://s.wordpress.com/mshots/v1/${encodeURIComponent(url)}?w=${width}`
}

export function projectImage(project: Project, index = 0): string {
  if (project.image) return project.image
  if (isRealUrl(project.liveUrl)) return screenshotUrl(project.liveUrl)
  const color = PLACEHOLDER_COLORS[index % PLACEHOLDER_COLORS.length]
  return `https://placehold.co/640x420/0b1120/${color}?text=Add+a+Live+Link&font=inter`
}
