import { access, constants, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { H3Event } from 'h3'
import type { CollectionDef, Item } from '../../data/adminSchema'
import bundledProjects from '../../data/projects.json'
import bundledChatbots from '../../data/chatbots.json'
import bundledTestimonials from '../../data/testimonials.json'
import bundledExperience from '../../data/experience.json'
import bundledSkills from '../../data/skills.json'

// Copies of the data files baked into the server at build time. Serverless hosts
// (like Vercel) don't ship the data/ folder, so reading from disk fails there.
// These let the dashboard still load; saving then needs NUXT_GITHUB_TOKEN.
const bundled: Record<string, unknown> = {
  projects: bundledProjects,
  chatbots: bundledChatbots,
  testimonials: bundledTestimonials,
  experience: bundledExperience,
  skills: bundledSkills
}

type Raw = { json: any; sha?: string }

function github(event: H3Event, file: string) {
  const config = useRuntimeConfig(event)
  if (!config.githubToken) return null
  return {
    token: String(config.githubToken),
    branch: String(config.githubBranch || 'main'),
    api: `https://api.github.com/repos/${config.githubRepo}/contents/${file}`
  }
}

export function storageMode(event: H3Event): 'github' | 'file' {
  return github(event, 'x') ? 'github' : 'file'
}

/** Can this server save? Always true with GitHub; otherwise needs a writable data folder. */
export async function canWrite(event: H3Event) {
  if (storageMode(event) === 'github') return true
  try {
    await access(resolve(process.cwd(), 'data'), constants.W_OK)
    return true
  } catch {
    return false
  }
}

const ghHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'portfolio-admin'
})

async function readRaw(event: H3Event, def: CollectionDef): Promise<Raw> {
  const gh = github(event, def.file)
  if (gh) {
    const res = await $fetch<{ content: string; sha: string }>(`${gh.api}?ref=${encodeURIComponent(gh.branch)}`, {
      headers: ghHeaders(gh.token)
    }).catch((e) => {
      throw createError({ statusCode: 502, statusMessage: `Could not read ${def.label} from GitHub (${e?.statusCode ?? 'network error'}).` })
    })
    return { json: JSON.parse(Buffer.from(res.content, 'base64').toString('utf8')), sha: res.sha }
  }
  try {
    return { json: JSON.parse(await readFile(resolve(process.cwd(), def.file), 'utf8')) }
  } catch {
    // No data folder on this host: fall back to the copy built into the server.
    return { json: JSON.parse(JSON.stringify(bundled[def.key])) }
  }
}

export async function readItems(event: H3Event, def: CollectionDef): Promise<Item[]> {
  const { json } = await readRaw(event, def)
  const items = def.root ? json?.[def.root] : json
  return Array.isArray(items) ? items : []
}

export async function writeItems(event: H3Event, def: CollectionDef, items: Item[]) {
  // Re-read first so settings stored beside the list (e.g. chatbots.json's metadata) are kept.
  const { json, sha } = await readRaw(event, def)
  const next = def.root ? { ...json, [def.root]: items } : items
  const body = JSON.stringify(next, null, 2) + '\n'

  const gh = github(event, def.file)
  if (gh) {
    await $fetch(gh.api, {
      method: 'PUT',
      headers: ghHeaders(gh.token),
      body: {
        message: `Update ${def.label.toLowerCase()} from admin dashboard`,
        content: Buffer.from(body, 'utf8').toString('base64'),
        sha,
        branch: gh.branch
      }
    }).catch((e) => {
      throw createError({
        statusCode: 502,
        statusMessage:
          e?.statusCode === 409 || e?.statusCode === 422
            ? 'The file changed on GitHub while you were editing. Reload and try again.'
            : `GitHub rejected the save (${e?.statusCode ?? 'network error'}). Check the token's permissions.`
      })
    })
    return
  }

  try {
    await writeFile(resolve(process.cwd(), def.file), body, 'utf8')
  } catch {
    throw createError({
      statusCode: 500,
      statusMessage: 'This host cannot save files. Set NUXT_GITHUB_TOKEN so saves are committed to GitHub instead.'
    })
  }
}
