import { COLLECTIONS } from '../../../data/adminSchema'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const entries = await Promise.all(COLLECTIONS.map(async (def) => [def.key, await readItems(event, def)] as const))
  return {
    collections: Object.fromEntries(entries),
    storage: storageMode(event),
    writable: await canWrite(event),
    dev: import.meta.dev
  }
})
