import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ABS_MAX_YEAR, ABS_MIN_YEAR, buildYear, MONTHS, WEEKDAYS, weekday, weekdayOrder, type Month } from "../lib/calendar";
import { DAY_COLORS, dayKey, exportAgenda, parseAgenda, STICKERS, useAgenda, type DayEntry } from "../lib/agenda";
import { activeMarks } from "../lib/holidays";
import { download, loadDraft } from "../lib/storage";
import { defaultConfig, type Config } from "../lib/types";
import { cn } from "../utils/cn";

interface PipApi { requestWindow(o: { width: number; height: number }): Promise<Window> }
const pipApi = () => (window as unknown as { documentPictureInPicture?: PipApi }).documentPictureInPicture;

const todayParts = () => {
  const n = new Date();
  return { y: n.getFullYear(), m: n.getMonth(), d: n.getDate() };
};

const Cross = () => (
  <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="ag-cross">
    <path d="M9 13 C 35 36, 62 66, 92 89" />
    <path d="M90 10 C 66 37, 34 62, 8 91" />
  </svg>
);

export default function Agenda() {
  const { data, update, setDay, saveFailed } = useAgenda();
  const [config, setConfig] = useState<Config>(defaultConfig);
  const [today, setToday] = useState(todayParts);
  const [shown, setShown] = useState({ y: today.y, m: today.m });
  const [mode, setMode] = useState<"tachar" | "anotar">("tachar");
  const [editing, setEditing] = useState<{ m: number; d: number } | null>(null);
  const [options, setOptions] = useState(false);
  const [pip, setPip] = useState<Window | null>(null);
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    document.title = "Mi almanaque";
    // Solo lectura: toma los feriados y el inicio de semana del generador.
    loadDraft().then((d) => d && setConfig(d.config)).catch(() => undefined);
    const t = setInterval(() => setToday((p) => {
      const n = todayParts();
      return n.d === p.d && n.m === p.m && n.y === p.y ? p : n;
    }), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(t);
  }, [message]);

  const months = useMemo(() => buildYear(shown.y, config.weekStart), [shown.y, config.weekStart]);
  const marks = useMemo(() => new Map(activeMarks({ ...config, year: shown.y }).map((k) => [`${k.month}-${k.day}`, k])), [config, shown.y]);
  const order = weekdayOrder(config.weekStart);
  const yearView = data.view === "ano";
  const todayKey = dayKey(today.y, today.m, today.d);

  const entryOf = (m: number, d: number): DayEntry => data.days[dayKey(shown.y, m, d)] ?? {};
  const isDone = (m: number, d: number) => entryOf(m, d).done ?? (data.autoCross && dayKey(shown.y, m, d) < todayKey);
  const move = (step: number) => setShown((s) => {
    const n = s.y * 12 + s.m + step * (yearView ? 12 : 1);
    const y = Math.floor(n / 12);
    return y < ABS_MIN_YEAR || y > ABS_MAX_YEAR ? s : { y, m: n % 12 };
  });
  const edit = (m: number, d: number, el: HTMLElement) => {
    opener.current = el;
    setOptions(false);
    setEditing({ m, d });
  };
  const closeEditor = () => {
    setEditing(null);
    opener.current?.focus();
  };

  const float = async () => {
    try {
      const w = await pipApi()!.requestWindow({ width: 460, height: 560 });
      document.querySelectorAll('style, link[rel="stylesheet"]').forEach((s) => w.document.head.appendChild(s.cloneNode(true)));
      w.document.documentElement.lang = "es";
      w.document.title = "Mi almanaque";
      w.addEventListener("pagehide", () => setPip(null));
      setOptions(false);
      setEditing(null);
      setPip(w);
    } catch {
      setMessage("No se pudo abrir la ventana flotante en este navegador.");
    }
  };
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setOptions(false);
    } catch {
      setMessage("No se pudo usar la pantalla completa. Prueba con F11.");
    }
  };

  const dayButton = (m: Month, d: number, wd: number, small: boolean) => {
    const e = entryOf(m.index, d);
    const done = isDone(m.index, d);
    const mark = marks.get(`${m.index}-${d}`);
    const isToday = dayKey(shown.y, m.index, d) === todayKey;
    const red = wd === 0 || wd === 6 || mark?.kind === "feriado";
    const label = [`${d} de ${m.name.toLowerCase()}`, isToday && "hoy", done && "tachado", mark?.label, e.sticker, e.note].filter(Boolean).join(", ");
    return (
      <button key={d} type="button" aria-label={label} title={[mark?.label, e.note].filter(Boolean).join("\n") || undefined}
        aria-pressed={mode === "tachar" ? done : undefined}
        aria-current={isToday ? "date" : undefined}
        onClick={(ev) => (mode === "tachar" ? setDay(dayKey(shown.y, m.index, d), { done: !done }) : edit(m.index, d, ev.currentTarget))}
        onContextMenu={(ev) => { ev.preventDefault(); edit(m.index, d, ev.currentTarget); }}
        className={cn("ag-day", small && "ag-small", red && "ag-red", isToday && "ag-today", e.color && "ag-tinted")}
        style={e.color ? { backgroundColor: e.color } : undefined}>
        <span className="ag-num">{d}</span>
        {e.sticker && !small && <span aria-hidden="true" className="ag-sticker">{e.sticker}</span>}
        {!small && (e.note || mark?.label) && <span className="ag-note">{e.note || mark?.label}</span>}
        {small && (e.note || e.sticker) && <span className="ag-dot" />}
        {done && <Cross />}
      </button>
    );
  };

  const grid = (m: Month, small: boolean) => (
    <div className={small ? "" : "flex min-h-0 flex-1 flex-col"}>
      <div className="grid grid-cols-7 text-center" aria-hidden="true">
        {order.map((w) => <span key={w} className={cn("py-1 text-xs font-bold", (w === 0 || w === 6) && "ag-redtext")}>{WEEKDAYS[w].slice(0, small ? 2 : 3)}</span>)}
      </div>
      <div className={cn("grid grid-cols-7", small ? "gap-px" : "min-h-0 flex-1 gap-1")} style={small ? undefined : { gridTemplateRows: `repeat(${m.weeks.length}, minmax(44px, 1fr))` }}>
        {m.weeks.flatMap((w, r) => w.days.map((d, i) => (d ? dayButton(m, d, order[i], small) : <span key={`v${r}-${i}`} />)))}
      </div>
    </div>
  );

  const current = editing && entryOf(editing.m, editing.d);
  const editKey = editing && dayKey(shown.y, editing.m, editing.d);
  const seg = (on: boolean) => cn("ag-btn", on && "ag-on");

  const body = (
    <div className={cn("agenda", data.dark && "ag-dark")}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className="wide text-2xl font-extrabold leading-none sm:text-4xl">{yearView ? shown.y : `${MONTHS[shown.m]} ${shown.y}`}</h1>
        <div className="flex gap-1">
          <button type="button" className="ag-btn" aria-label={yearView ? "Año anterior" : "Mes anterior"} onClick={() => move(-1)}>←</button>
          <button type="button" className="ag-btn" onClick={() => setShown({ y: today.y, m: today.m })}>Hoy</button>
          <button type="button" className="ag-btn" aria-label={yearView ? "Año siguiente" : "Mes siguiente"} onClick={() => move(1)}>→</button>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex gap-1" role="group" aria-label="Al tocar un día">
          <button type="button" aria-pressed={mode === "tachar"} className={seg(mode === "tachar")} onClick={() => setMode("tachar")}>Tachar</button>
          <button type="button" aria-pressed={mode === "anotar"} className={seg(mode === "anotar")} onClick={() => setMode("anotar")}>Anotar</button>
        </div>
        <div className="flex gap-1" role="group" aria-label="Vista">
          <button type="button" aria-pressed={!yearView} className={seg(!yearView)} onClick={() => update((d) => ({ ...d, view: "mes" }))}>Mes</button>
          <button type="button" aria-pressed={yearView} className={seg(yearView)} onClick={() => update((d) => ({ ...d, view: "ano" }))}>Año</button>
        </div>
        <button type="button" aria-expanded={options} className="ag-btn ml-auto" onClick={() => setOptions(!options)}>Opciones</button>
      </div>

      {options && (
        <section aria-label="Opciones" className="ag-panel grid gap-3">
          <label className="flex items-center gap-2"><input type="checkbox" className="size-[18px]" checked={data.autoCross} onChange={(e) => update((d) => ({ ...d, autoCross: e.target.checked }))} />Tachar solos los días pasados</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="size-[18px]" checked={data.dark} onChange={(e) => update((d) => ({ ...d, dark: e.target.checked }))} />Fondo oscuro</label>
          {!pip && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {pipApi() && <button type="button" className="ag-btn ag-on" onClick={float}>Mantener siempre visible</button>}
                <button type="button" className="ag-btn" onClick={fullscreen}>Pantalla completa</button>
                <button type="button" className="ag-btn" onClick={() => download(exportAgenda(data), "mi-almanaque-anotaciones.json")}>Exportar anotaciones</button>
                <button type="button" className="ag-btn" onClick={() => fileInput.current?.click()}>Importar</button>
              </div>
              {!pipApi() && <p className="text-sm">Para mantenerlo encima de otras ventanas, ábrelo en Chrome o Edge de escritorio.</p>}
              <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  const days = await parseAgenda(f);
                  update((d) => ({ ...d, days: { ...d.days, ...days } }));
                  setMessage(`Días importados: ${Object.keys(days).length}.`);
                } catch {
                  setMessage("El archivo no contiene anotaciones de este almanaque.");
                }
              }} />
            </>
          )}
        </section>
      )}
      {(saveFailed || message) && <p role="status" className="ag-panel font-semibold">{saveFailed ? "Este navegador no permite guardar. Exporta tus anotaciones antes de cerrar." : message}</p>}

      {yearView ? (
        <div className="grid flex-1 grid-cols-[repeat(auto-fill,minmax(210px,1fr))] content-start gap-5">
          {months.map((m) => (
            <section key={m.index}>
              <h2><button type="button" className="ag-month" onClick={() => { setShown({ y: shown.y, m: m.index }); update((d) => ({ ...d, view: "mes" })); }}>{m.name}</button></h2>
              {grid(m, true)}
            </section>
          ))}
        </div>
      ) : grid(months[shown.m], false)}

      {editing && current && editKey && (
        <div className="ag-shade" onClick={(e) => e.target === e.currentTarget && closeEditor()} onKeyDown={(e) => e.key === "Escape" && closeEditor()}>
          <section role="dialog" aria-modal="true" aria-label="Anotar el día" className="ag-panel ag-editor">
            <h2 className="text-lg font-bold">{WEEKDAYS[weekday(shown.y, editing.m, editing.d)]} {editing.d} de {MONTHS[editing.m].toLowerCase()}</h2>
            <label className="grid gap-1 text-sm font-semibold">Anotación
              <textarea autoFocus rows={3} value={current.note ?? ""} onChange={(e) => setDay(editKey, { note: e.target.value })} placeholder="Turno con el dentista a las 10" className="ag-input" />
            </label>
            <div role="group" aria-label="Sticker" className="flex flex-wrap gap-1">
              {STICKERS.map((s) => <button key={s} type="button" aria-label={`Sticker ${s}`} aria-pressed={current.sticker === s} className={cn(seg(current.sticker === s), "w-10 px-0 text-lg")} onClick={() => setDay(editKey, { sticker: current.sticker === s ? undefined : s })}>{s}</button>)}
            </div>
            <div role="group" aria-label="Color" className="flex flex-wrap gap-1.5">
              {DAY_COLORS.map(([name, hex]) => <button key={hex} type="button" aria-label={`Color ${name}`} aria-pressed={current.color === hex} className="ag-color" style={{ backgroundColor: hex }} onClick={() => setDay(editKey, { color: current.color === hex ? undefined : hex })}>{current.color === hex ? "✓" : ""}</button>)}
            </div>
            <label className="flex items-center gap-2"><input type="checkbox" className="size-[18px]" checked={isDone(editing.m, editing.d)} onChange={(e) => setDay(editKey, { done: e.target.checked })} />Día tachado</label>
            <div className="flex justify-between gap-2">
              <button type="button" className="ag-btn" onClick={() => setDay(editKey, { note: undefined, sticker: undefined, color: undefined })}>Borrar contenido</button>
              <button type="button" className="ag-btn ag-on" onClick={closeEditor}>Listo</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );

  if (!pip) return body;
  return (
    <>
      {createPortal(body, pip.document.body)}
      <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold text-ink">Tu almanaque está en la ventana flotante</h1>
        <p>Puedes minimizar esta ventana, pero no la cierres: la flotante se cerraría también.</p>
        <button type="button" className="mx-auto rounded-[3px] bg-ink px-4 py-2 font-semibold text-white" onClick={() => pip.close()}>Traerlo de vuelta</button>
      </main>
    </>
  );
}
