import { t } from './i18n'
import type { Direction } from '../db/ledger'

export const LABELS: Record<Direction, string> = {
  credit_given: t('I gave credit'),
  payment_received: t('They paid me'),
  credit_taken: t('I took credit'),
  payment_made: t('I paid them'),
}
