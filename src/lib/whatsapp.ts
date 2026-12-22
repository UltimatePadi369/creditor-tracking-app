/** Ghana numbers: 0241234567 or +233 24 123 4567 become 233241234567. */
export function whatsappLink(phone: string, message: string) {
  let digits = phone.replace(/\D/g, '').replace(/^00/, '')
  if (/^0\d{9}$/.test(digits)) digits = `233${digits.slice(1)}`
  // Without a usable number, WhatsApp asks who to send to.
  const to = digits.length >= 11 ? digits : ''
  return `https://wa.me/${to}?text=${encodeURIComponent(message)}`
}
