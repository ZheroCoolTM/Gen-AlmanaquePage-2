import { useCallback, useEffect, useState } from "react";

export interface DayEntry {
  /** undefined = sin decidir: puede tacharse solo si ya pasó */
  done?: boolean;
  note?: string;
  sticker?: string;
  color?: string;
}

export interface AgendaData {
  days: Record<string, DayEntry>;
  view: "mes" | "ano";
  autoCross: boolean;
  dark: boolean;
}

const KEY = "almanaque-agenda";
const EMPTY: AgendaData = { days: {}, view: "mes", autoCross: false, dark: false };

export const dayKey = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export const STICKERS = ["⭐", "❤️", "🎂", "🎉", "📌", "💰", "💊", "🩺", "✈️", "🏋️", "📚", "🛒"];
export const DAY_COLORS: [string, string][] = [
  ["amarillo", "#ffe066"], ["verde", "#a8e0b0"], ["celeste", "#a5d8f3"], ["rosa", "#f8b9cb"], ["naranja", "#ffc38a"],
];

function cleanDays(raw: unknown): Record<string, DayEntry> {
  const out: Record<string, DayEntry> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== "object") continue;
    const e: DayEntry = {};
    if (typeof v.done === "boolean") e.done = v.done;
    if (typeof v.note === "string" && v.note) e.note = v.note;
    if (STICKERS.includes(v.sticker)) e.sticker = v.sticker;
    if (DAY_COLORS.some(([, hex]) => hex === v.color)) e.color = v.color;
    if (Object.keys(e).length) out[k] = e;
  }
  return out;
}

function read(): AgendaData | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return { days: cleanDays(raw.days), view: raw.view === "ano" ? "ano" : "mes", autoCross: raw.autoCross === true, dark: raw.dark === true };
  } catch {
    return null;
  }
}

export function useAgenda() {
  const [data, setData] = useState<AgendaData>(() => read() ?? EMPTY);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    // Mantiene iguales todas las ventanas abiertas.
    const sync = (e: StorageEvent) => { if (e.key === KEY) setData(read() ?? EMPTY); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const update = useCallback((fn: (d: AgendaData) => AgendaData) => {
    setData((prev) => {
      const next = fn(prev);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
      return next;
    });
  }, []);

  const setDay = useCallback((key: string, patch: DayEntry) =>
    update((d) => ({ ...d, days: cleanDays({ ...d.days, [key]: { ...d.days[key], ...patch } }) })), [update]);

  return { data, update, setDay, saveFailed };
}

export const exportAgenda = (d: AgendaData) =>
  new Blob([JSON.stringify({ app: KEY, version: 1, days: d.days }, null, 2)], { type: "application/json" });

export async function parseAgenda(file: File): Promise<Record<string, DayEntry>> {
  const raw = JSON.parse(await file.text());
  if (raw?.app !== KEY) throw new Error("formato");
  return cleanDays(raw.days);
}
