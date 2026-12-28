/** Calendar arithmetic on YYYY-MM-DD and YYYY-MM strings. UTC throughout, so clock changes have no effect. */
const DAY_MS = 86_400_000
const toTime = (iso: string) => Date.parse(iso + 'T00:00:00Z')

export function addDays(iso: string, days: number) {
  return new Date(toTime(iso) + days * DAY_MS).toISOString().slice(0, 10)
}
/** Whole days from one date to another. Negative when `to` comes first. */
export function daysBetween(from: string, to: string) {
  return Math.round((toTime(to) - toTime(from)) / DAY_MS)
}
export function addMonths(month: string, offset: number) {
  const [year, number] = month.split('-').map(Number)
  return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7)
}
export function monthsBetween(from: string, to: string) {
  const [fromYear, fromMonth] = from.split('-').map(Number)
  const [toYear, toMonth] = to.split('-').map(Number)
  return (toYear - fromYear) * 12 + toMonth - fromMonth
}
export function daysInMonth(month: string) {
  const [year, number] = month.split('-').map(Number)
  return new Date(Date.UTC(year, number, 0)).getUTCDate()
}
/** A day of a month. A day past the end becomes the last one, so the 31st falls on 28 February. */
export function dayOfMonth(month: string, day: number) {
  return month + '-' + String(Math.min(day, daysInMonth(month))).padStart(2, '0')
}
/** Weeks start on Monday. */
export function weekStart(iso: string) {
  const weekday = new Date(toTime(iso)).getUTCDay()
  return addDays(iso, -((weekday + 6) % 7))
}
