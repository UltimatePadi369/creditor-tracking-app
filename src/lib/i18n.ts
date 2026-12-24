// Screens are keyed by their English text. Anything without a Twi line stays in English.
const TWI: Record<string, string> = {
  'Chase': 'Ka gyeɛ',
  'Ledger': 'Akontaabu',
  '+ Add': '+ Fa ka ho',
  'Visuals': 'Mfonini',
  'More': 'Pii',
  'You are owed': 'Sika a wɔde wo',
  'You owe': 'Sika a wode',
  'Who to chase today': 'Wɔn a ɛsɛ sɛ wobisa wɔn ka nnɛ',
  'I gave credit': 'Mede adeɛ afirii',
  'They paid me': 'Watua me',
  'I took credit': 'Mede adeɛ afa bosea',
  'I paid them': 'Matua no',
  'Who': 'Hwan',
  'New person': 'Onipa foforɔ',
  'Name': 'Din',
  'Phone (optional)': 'Fon nɔma (sɛ wopɛ)',
  'Amount (GHS)': 'Sika dodoɔ (GHS)',
  'Note (optional)': 'Nsɛm tiawa (sɛ wopɛ)',
  'Promised pay date (optional)': 'Da a wahyɛ bɔ sɛ ɔbɛtua (sɛ wopɛ)',
  'Save entry': 'Kora so',
  'Saved': 'Yɛakora so',
  'Cash': 'Sika pa',
  'Record payment': 'Kyerɛw sika a watua',
  'Call': 'Frɛ no',
  'Remind on WhatsApp': 'Kae no wɔ WhatsApp so',
  'Void': 'Twa mu',
  'Settled': 'Watua ne nyinaa',
  'Share': 'Fa mena',
  'Close': 'To mu',
  'Sign in': 'Wura mu',
  'Wrong PIN': 'PIN no nyɛ papa',
  'Due today': 'Ɛsɛ sɛ ɔtua nnɛ',
  'Not due': 'Berɛ no nsoeɛ',
  'Hello {name}, a friendly reminder that your balance is {amount}. Thank you.': 'Agoo {name}, yɛrekae wo sɛ wo ka a aka yɛ {amount}. Yɛda wo ase.',
  'Hello {name}, we received your payment of {amount}. Thank you.': 'Agoo {name}, yɛn nsa aka {amount} a wotuaeɛ no. Yɛda wo ase.',
  'Hello {name}, we recorded credit of {amount}. Thank you.': 'Agoo {name}, yɛakyerɛw {amount} ka ato wo din so. Yɛda wo ase.',
}

export const language = () => (localStorage.getItem('language') === 'tw' ? 'tw' : 'en')

export function t(english: string, values: Record<string, string> = {}) {
  const text = (language() === 'tw' && TWI[english]) || english
  return text.replace(/\{(\w+)\}/g, (hole, key: string) => values[key] ?? hole)
}

/** Reloads so that every screen picks up the new language. */
export function setLanguage(next: 'en' | 'tw') {
  localStorage.setItem('language', next)
  location.reload()
}
