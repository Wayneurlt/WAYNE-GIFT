export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  if (!adminConfigured(event)) {
    throw createError({ statusCode: 503, statusMessage: 'Admin sign-in is not set up on this server yet.' })
  }
  assertNotRateLimited(event)

  const body = await readBody<{ email?: unknown; password?: unknown }>(event)
  const email = typeof body?.email === 'string' ? body.email : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!checkCredentials(event, email, password)) {
    const left = recordFailure(event)
    await new Promise((resolve) => setTimeout(resolve, 600))
    throw createError({
      statusCode: 401,
      statusMessage:
        left > 0
          ? `Wrong email or password. ${left} attempt${left === 1 ? '' : 's'} left before a temporary lockout.`
          : 'Wrong email or password. Sign-in is now locked for 15 minutes.',
      data: { attemptsLeft: left }
    })
  }

  clearFailures(event)
  startSession(event)
  return { ok: true }
})
