import { memo, useMemo } from "react";
import { buildYear, WEEKDAYS, weekdayOrder } from "../lib/calendar";
import { activeMarks } from "../lib/holidays";
import { CUSTOM_PLACE, type Config } from "../lib/types";
import { cn } from "../utils/cn";

type Zone = "top" | "bottom" | "left" | "right" | "free";

function zoneOf(place: string): Zone {
  const p = place.toLowerCase();
  if (p.includes("izquierdo")) return "left";
  if (p.includes("lateral")) return "right";
  if (p.includes("superior") || p === "encabezado") return "top";
  if (p.includes("inferior") || p.startsWith("pie") || p === "sector publicitario") return "bottom";
  return "free";
}

function collectZones(c: Config): Record<Zone, string[]> {
  const z: Record<Zone, string[]> = { top: [], bottom: [], left: [], right: [], free: [] };
  const add = (place: string, label: string) =>
    z[place === CUSTOM_PLACE ? "free" : zoneOf(place)].push(label);
  const e = c.elements;
  if (e.title && c.texts.title.text) add(c.texts.title.place, c.texts.title.text);
  if (e.images) c.images.forEach((i) => i.use !== "referencia" && add(i.place, i.role));
  if (e.logo) c.logos.forEach((l) => add(l.place, l.kind === "logotipo" ? "Logotipo" : "Marca"));
  if (e.companyName && c.texts.companyName.text) add(c.texts.companyName.place, c.texts.companyName.text);
  if (e.phrases) c.phrases.forEach((p, i) => p.text.trim() && add(p.place, `Mensaje ${i + 1}`));
  if (e.adText && c.texts.adText.text) add(c.texts.adText.place, "Publicidad");
  if (e.extraInfo && c.texts.extraInfo.text) add(c.texts.extraInfo.place, "Información");
  if (e.dedication && c.texts.dedication.text) add(c.texts.dedication.place, "Dedicatoria");
  if (e.thanks && c.texts.thanks.text) add(c.texts.thanks.place, "Agradecimiento");
  if (e.contact && c.contact.some((f) => f.on && f.value.trim())) add(c.contactPlace.place, "Contacto");
  return z;
}

function ZoneBox({ items, side }: { items: string[]; side?: boolean }) {
  if (!items.length) return null;
  return (
    <div className={cn("flex items-center justify-center gap-[1em] overflow-hidden border border-dashed border-field bg-wash p-[0.6em] text-soft", side && "w-[4em] shrink-0 [writing-mode:vertical-rl]")}>
      {items.map((t, i) => <span key={i} className="truncate text-[0.95em] font-semibold">{t}</span>)}
    </div>
  );
}

export const CalendarSheet = memo(function CalendarSheet({ config: c, zones = true }: { config: Config; zones?: boolean }) {
  const months = useMemo(() => buildYear(c.year, c.weekStart), [c.year, c.weekStart]);
  const marks = useMemo(() => new Map(activeMarks(c).map((m) => [`${m.month}-${m.day}`, m])), [c]);
  const z = zones ? collectZones(c) : null;
  const cols = Number(c.layout.split("x")[0]);
  const order = weekdayOrder(c.weekStart);
  const wk = c.elements.weekNumbers;
  const ems = cols * (wk ? 16.4 : 14.6) + (cols - 1) * 1.8 + 4 + (z?.left.length ? 5 : 0) + (z?.right.length ? 5 : 0);
  const red = (wd: number) => c.highlightWeekend && (wd === 0 || wd === 6);

  return (
    <div className="sheet w-full">
      <div className="bg-white p-[2em] text-text" style={{ fontSize: `calc(100cqw / ${ems})` }}>
        <p className={cn("text-center font-extrabold leading-none text-ink wide", c.elements.bigYear ? "text-[5.6em]" : "text-[2em]")}>{c.year}</p>
        <div className="mt-[1.8em] grid gap-[1.2em]">
          {z && <ZoneBox items={z.top} />}
          <div className="flex gap-[1em]">
            {z && <ZoneBox items={z.left} side />}
            <div className="grid min-w-0 flex-1 gap-x-[1.8em] gap-y-[1.6em]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {months.map((m) => (
                <table key={m.index} className="w-full table-fixed self-start border-collapse text-center tabular-nums">
                  <caption className="mb-[0.3em] bg-ink py-[0.25em] text-[1.15em] font-bold leading-tight text-white">{m.name}</caption>
                  <thead>
                    <tr>
                      {wk && <th scope="col" className="text-[0.75em] font-medium text-soft"><abbr title="Semana" className="no-underline">Sem</abbr></th>}
                      {order.map((d) => (
                        <th key={d} scope="col" className={cn("text-[0.85em] font-bold leading-[1.9]", red(d) ? "text-red" : "text-ink")}>
                          <abbr title={WEEKDAYS[d]} className="no-underline">{WEEKDAYS[d].slice(0, 2)}</abbr>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {m.weeks.map((w, wi) => (
                      <tr key={wi}>
                        {wk && <th scope="row" className="text-[0.75em] font-normal text-soft">{w.number}</th>}
                        {w.days.map((d, i) => {
                          const mark = d ? marks.get(`${m.index}-${d}`) : undefined;
                          const fer = mark?.kind === "feriado" && c.highlightHolidays;
                          return (
                            <td key={i} title={mark?.label || undefined} className={cn(
                              "p-0 text-[1.05em] font-medium leading-[1.65]",
                              red(order[i]) && "text-red",
                              mark?.kind === "especial" && "font-bold outline-2 -outline-offset-2 outline-ink",
                              fer && "bg-red font-bold text-white",
                            )}>{d}</td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}
            </div>
            {z && <ZoneBox items={z.right} side />}
          </div>
          {z && <ZoneBox items={z.bottom} />}
          {z && <ZoneBox items={z.free.map((t) => `${t} (libre)`)} />}
        </div>
      </div>
    </div>
  );
});
