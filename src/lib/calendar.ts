/**
 * Cálculo del calendario gregoriano con aritmética entera.
 * No usa Date para construir la estructura; Date se usa solo en
 * verifyYear() como segundo cálculo independiente.
 */

export type WeekStart = "mon" | "sun";

export const ABS_MIN_YEAR = 1583; // primer año gregoriano completo
export const ABS_MAX_YEAR = 9999;

export const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

/** Índice 0 = domingo */
export const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export interface Week {
  number: number;
  /** 7 celdas; null = celda vacía */
  days: (number | null)[];
}

export interface Month {
  index: number; // 0-11
  name: string;
  length: number;
  firstWeekday: number; // 0 = domingo
  weeks: Week[];
}

export const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function daysInMonth(year: number, month: number): number {
  return [31, isLeap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month];
}

/** Método de Sakamoto. month 0-11; devuelve 0 = domingo. */
export function weekday(year: number, month: number, day: number): number {
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  const y = month < 2 ? year - 1 : year;
  return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t[month] + day) % 7;
}

export function dayOfYear(year: number, month: number, day: number): number {
  let n = day;
  for (let m = 0; m < month; m++) n += daysInMonth(year, m);
  return n;
}

function isoWeeksInYear(year: number): number {
  const jan1 = weekday(year, 0, 1);
  return jan1 === 4 || (jan1 === 3 && isLeap(year)) ? 53 : 52;
}

/** Lunes: ISO 8601. Domingo: la semana 1 es la que contiene el 1 de enero. */
export function weekNumber(year: number, month: number, day: number, start: WeekStart): number {
  const doy = dayOfYear(year, month, day);
  if (start === "sun") return Math.floor((doy - 1 + weekday(year, 0, 1)) / 7) + 1;
  const isoDay = weekday(year, month, day) || 7;
  const w = Math.floor((doy - isoDay + 10) / 7);
  if (w < 1) return isoWeeksInYear(year - 1);
  if (w > isoWeeksInYear(year)) return 1;
  return w;
}

export function weekdayOrder(start: WeekStart): number[] {
  return start === "mon" ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
}

export function buildYear(year: number, start: WeekStart): Month[] {
  return MONTHS.map((name, index) => {
    const length = daysInMonth(year, index);
    const firstWeekday = weekday(year, index, 1);
    const lead = weekdayOrder(start).indexOf(firstWeekday);
    const weeks: Week[] = [];
    for (let slot = 0; slot < lead + length; slot += 7) {
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = slot + i - lead + 1;
        return d >= 1 && d <= length ? d : null;
      });
      const first = days.find((d) => d !== null) as number;
      weeks.push({ number: weekNumber(year, index, first, start), days });
    }
    return { index, name, length, firstWeekday, weeks };
  });
}

/** Recorre cada celda y la compara con el motor de fechas del navegador. */
export function verifyYear(year: number, start: WeekStart): { ok: boolean; checked: number } {
  const order = weekdayOrder(start);
  const cursor = new Date(Date.UTC(year, 0, 1));
  let checked = 0;
  for (const m of buildYear(year, start)) {
    for (const w of m.weeks) {
      for (let i = 0; i < 7; i++) {
        const d = w.days[i];
        if (d === null) continue;
        if (
          cursor.getUTCFullYear() !== year ||
          cursor.getUTCMonth() !== m.index ||
          cursor.getUTCDate() !== d ||
          cursor.getUTCDay() !== order[i]
        ) {
          return { ok: false, checked };
        }
        checked++;
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
    }
  }
  return { ok: checked === (isLeap(year) ? 366 : 365), checked };
}
