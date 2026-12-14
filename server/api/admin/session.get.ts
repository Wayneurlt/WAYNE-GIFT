export default defineEventHandler((event) => {
  return { configured: adminConfigured(event), authenticated: isAdmin(event) }
})
