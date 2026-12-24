// The PIN stops casual snooping. It does not encrypt the records.
const KEY = 'pin'

async function hash(pin: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100_000 }, key, 256)
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('')
}

export const hasPin = () => localStorage.getItem(KEY) !== null
export const removePin = () => localStorage.removeItem(KEY)

export async function setPin(pin: string) {
  const salt = crypto.randomUUID()
  localStorage.setItem(KEY, `${salt}:${await hash(pin, salt)}`)
}

export async function checkPin(pin: string) {
  const [salt, saved] = (localStorage.getItem(KEY) ?? '').split(':')
  return saved === (await hash(pin, salt))
}
