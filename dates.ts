export type MadridNow = { date: string; time: string };

/** Fecha y hora actuales en España. */
export function nowMadrid(date: Date = new Date()): MadridNow {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const hour = get("hour").padStart(2, "0");
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${hour === "24" ? "00" : hour}:${get("minute").padStart(2, "0")}`,
  };
}

export function todayMadrid(): string {
  return nowMadrid().date;
}

/** Formatea YYYY-MM-DD como "vie, 12 jun". */
export function formatRideDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  return new Intl.DateTimeFormat("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Europe/Madrid",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

export function isUpcoming(date: string, time: string, now: MadridNow = nowMadrid()): boolean {
  return date > now.date || (date === now.date && time >= now.time);
}
