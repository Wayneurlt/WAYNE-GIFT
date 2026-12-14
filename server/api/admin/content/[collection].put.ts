import { getCollection, validateCollection } from '../../../../data/adminSchema'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  assertSameOrigin(event)

  const def = getCollection(getRouterParam(event, 'collection') ?? '')
  if (!def) throw createError({ statusCode: 404, statusMessage: 'Unknown section.' })

  const body = await readBody<{ items?: unknown }>(event)
  const { value, errors } = validateCollection(def, body?.items)
  if (errors.length) {
    const first = errors[0]
    const title = first.index >= 0 ? value[first.index]?.[def.uniqueBy ?? def.fields[0].key] : undefined
    throw createError({
      statusCode: 400,
      statusMessage: title ? `"${title}": ${first.message}` : first.message,
      data: { ...first, count: errors.length }
    })
  }

  await writeItems(event, def, value)
  return { items: value, storage: storageMode(event) }
})
