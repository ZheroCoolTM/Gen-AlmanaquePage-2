import { daysInMonth, weekday } from "./calendar";
import type { Config } from "./types";

export interface Holiday {
  id: string;
  month: number;
  day: number;
  label: string;
}

export interface Mark {
  month: number;
  day: number;
  label: string;
  kind: "feriado" | "especial";
}

/** Domingo de Pascua (algoritmo gregoriano anónimo). */
export function easter(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return { month: Math.floor(n / 31) - 1, day: (n % 31) + 1 };
}

function shift(year: number, month: number, day: number, delta: number) {
  let m = month;
  let d = day + delta;
  while (d < 1) { m--; d += daysInMonth(year, m); }
  while (d > daysInMonth(year, m)) { d -= daysInMonth(year, m); m++; }
  return { month: m, day: d };
}

/** Feriados nacionales según la Ley 27.399, sin días no laborables puente ni decretos. */
export function argentinaHolidays(year: number): Holiday[] {
  const e = easter(year);
  const movable = (month: number, day: number) => {
    const w = weekday(year, month, day);
    if (w === 2 || w === 3) return shift(year, month, day, 1 - w);
    if (w === 4 || w === 5) return shift(year, month, day, 8 - w);
    return { month, day };
  };
  const all: Holiday[] = [
    { id: "ano-nuevo", month: 0, day: 1, label: "Año Nuevo" },
    { id: "carnaval-1", ...shift(year, e.month, e.day, -48), label: "Carnaval" },
    { id: "carnaval-2", ...shift(year, e.month, e.day, -47), label: "Carnaval" },
    { id: "memoria", month: 2, day: 24, label: "Día de la Memoria por la Verdad y la Justicia" },
    { id: "malvinas", month: 3, day: 2, label: "Día del Veterano y de los Caídos en Malvinas" },
    { id: "viernes-santo", ...shift(year, e.month, e.day, -2), label: "Viernes Santo" },
    { id: "trabajo", month: 4, day: 1, label: "Día del Trabajador" },
    { id: "mayo", month: 4, day: 25, label: "Día de la Revolución de Mayo" },
    { id: "guemes", ...movable(5, 17), label: "Paso a la Inmortalidad del Gral. Güemes" },
    { id: "belgrano", month: 5, day: 20, label: "Paso a la Inmortalidad del Gral. Belgrano" },
    { id: "independencia", month: 6, day: 9, label: "Día de la Independencia" },
    { id: "san-martin", ...movable(7, 17), label: "Paso a la Inmortalidad del Gral. San Martín" },
    { id: "diversidad", ...movable(9, 12), label: "Día del Respeto a la Diversidad Cultural" },
    { id: "soberania", ...movable(10, 20), label: "Día de la Soberanía Nacional" },
    { id: "inmaculada", month: 11, day: 8, label: "Inmaculada Concepción de María" },
    { id: "navidad", month: 11, day: 25, label: "Navidad" },
  ];
  return all.sort((x, y) => x.month - y.month || x.day - y.day);
}

/** Fechas que realmente se muestran, con la configuración y el año actuales. */
export function activeMarks(c: Config): Mark[] {
  const marks: Mark[] = [];
  if (c.elements.holidays && c.argentina) {
    for (const h of argentinaHolidays(c.year)) {
      if (!c.excludedHolidays.includes(h.id)) marks.push({ month: h.month, day: h.day, label: h.label, kind: "feriado" });
    }
  }
  for (const d of c.dates) {
    if (!(d.kind === "feriado" ? c.elements.holidays : c.elements.specialDates)) continue;
    if (!d.everyYear && d.year !== c.year) continue;
    if (d.day < 1 || d.day > daysInMonth(c.year, d.month)) continue;
    marks.push({ month: d.month, day: d.day, label: d.label.trim(), kind: d.kind });
  }
  // En un mismo día el feriado va último: es la marca que prevalece en la cuadrícula.
  return marks.sort((a, b) => a.month - b.month || a.day - b.day || a.kind.localeCompare(b.kind));
}
