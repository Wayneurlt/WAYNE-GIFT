// Usage: npm run admin:hash -- "your password"
// Prints a value for NUXT_ADMIN_PASSWORD_HASH so the plain password never has to
// be stored on your host.
import { randomBytes, scryptSync } from 'node:crypto'

const password = process.argv[2]
if (!password || password.length < 10) {
  console.error('Pass a password of at least 10 characters:  npm run admin:hash -- "your password"')
  process.exit(1)
}
const salt = randomBytes(16)
const hash = scryptSync(password, salt, 64)
console.log(`scrypt:${salt.toString('hex')}:${hash.toString('hex')}`)
