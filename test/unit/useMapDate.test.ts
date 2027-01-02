import { describe, it, expect } from 'vitest'
import { addStayDaysToApiDate, formatLegDate, toApiDate, toInputDate } from '../../app/composables/useMapDate'

describe('useMapDate helpers', () => {
  it('converts API dd/MM/yyyy to input yyyy-MM-dd', () => {
    expect(toInputDate('27/01/2027')).toBe('2027-01-27')
  })

  it('converts input yyyy-MM-dd to API dd/MM/yyyy', () => {
    expect(toApiDate('2027-01-27')).toBe('27/01/2027')
  })

  it('advances date by 3 stay days in API format', () => {
    expect(addStayDaysToApiDate('2026-02-10')).toBe('13/02/2026')
    expect(addStayDaysToApiDate('2026-02-27')).toBe('02/03/2026')
  })

  it('formats leg date for timeline display', () => {
    expect(formatLegDate('27/01/2027')).toBe('27 Jan')
  })
})
