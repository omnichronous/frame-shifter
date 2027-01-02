import { addDays, format, isValid, parse } from 'date-fns'

export const DEFAULT_STAY_NIGHTS = 3
export const DEFAULT_PENDING_DATE = '2027-01-27'

export function toInputDate(apiDate: string): string {
  const parsed = parse(apiDate, 'dd/MM/yyyy', new Date())
  return isValid(parsed) ? format(parsed, 'yyyy-MM-dd') : DEFAULT_PENDING_DATE
}

export function toApiDate(inputDate: string): string {
  const parsed = parse(inputDate, 'yyyy-MM-dd', new Date())
  return isValid(parsed) ? format(parsed, 'dd/MM/yyyy') : format(parse(DEFAULT_PENDING_DATE, 'yyyy-MM-dd', new Date()), 'dd/MM/yyyy')
}

export function addStayDaysToApiDate(inputDate: string, days = DEFAULT_STAY_NIGHTS): string {
  const parsed = parse(inputDate, 'yyyy-MM-dd', new Date())
  const base = isValid(parsed) ? parsed : parse(DEFAULT_PENDING_DATE, 'yyyy-MM-dd', new Date())
  return format(addDays(base, days), 'dd/MM/yyyy')
}

export function formatLegDate(apiDate: string): string {
  const parsed = parse(apiDate, 'dd/MM/yyyy', new Date())
  return isValid(parsed) ? format(parsed, 'd MMM') : apiDate
}

export function useMapDate(
  currentOriginDate: Ref<string | null> | ComputedRef<string | null>,
  updateCurrentOriginDate: (date: string) => void,
) {
  const pendingDate = ref(DEFAULT_PENDING_DATE)

  const currentDate = computed({
    get: () => {
      if (!currentOriginDate.value) {
        return pendingDate.value
      }
      return toInputDate(currentOriginDate.value)
    },
    set: (value: string) => {
      if (!value) return
      const apiFormat = toApiDate(value)
      if (!currentOriginDate.value) {
        pendingDate.value = value
      } else {
        updateCurrentOriginDate(apiFormat)
      }
    },
  })

  const dateForApi = computed(() => {
    if (!currentOriginDate.value) {
      return toApiDate(pendingDate.value)
    }
    return currentOriginDate.value
  })

  return {
    pendingDate,
    currentDate,
    dateForApi,
  }
}
