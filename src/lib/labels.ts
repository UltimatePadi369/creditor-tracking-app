import type { Direction } from '../db/ledger'

export const LABELS: Record<Direction, string> = {
  credit_given: 'I gave credit',
  payment_received: 'They paid me',
  credit_taken: 'I took credit',
  payment_made: 'I paid them',
}
