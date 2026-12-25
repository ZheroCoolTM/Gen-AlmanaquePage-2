import { useMemo, useState } from "react";
import { daysInMonth, MONTHS, verifyYear, WEEKDAYS, weekday } from "../lib/calendar";
import { activeMarks, argentinaHolidays } from "../lib/holidays";
import { renderTemplate } from "../lib/image";
import { attachments, formatSpec, getWarnings, promptFilename, templateName, type StepId } from "../lib/prompt";
import { copyText, download } from "../lib/storage";
import {
  ELEMENT_INFO, LOGO_PLACES, newLogo, PLACES, PURPOSES, SIZES, TONES, TYPOGRAPHIES, uid, USAGES, VISUAL_STYLES,
  type Config, type ElementKey, type LogoItem, type TextKey,
} from "../lib/types";
import { CalendarSheet } from "./CalendarSheet";
import { readAll, setElement, type PanelProps } from "./PanelsContent";
import { Activate, Button, Check, Choice, Field, FileButton, PlacePicker, Select, Swatches, Text } from "./ui";

export function LogosPanel({ c, patch, notify }: PanelProps) {
  const add = (kind: LogoItem["kind"]) => async (files: File[]) => {
    const read = await readAll(files, notify);
    if (!read.length) return;
    patch((p) => ({
      logos: [...p.logos, ...read.map((r) => newLogo({ ...r, kind, exact: kind === "logotipo" }))],
      elements: { ...p.elements, logo: true },
    }));
  };
  const edit = (id: string, v: Partial<LogoItem>) => patch((p) => ({ logos: p.logos.map((l) => (l.id === id ? { ...l, ...v } : l)) }));
  return (
    <div className="grid gap-5">
      <Activate label="Incorporar logotipo o marca" on={c.elements.logo} onChange={(v) => setElement(patch, "logo", v)}
        off="El prompt indicará que no aparezca ninguna marca." />
      {c.elements.logo && (
        <>
          <div className="flex flex-wrap gap-2">
            <FileButton variant="primary" onFiles={add("logotipo")}>Cargar logotipo</FileButton>
            <FileButton onFiles={add("marca")}>Cargar imagen de marca</FileButton>
          </div>
          <ul className="grid gap-6">
            {c.logos.map((l) => (
              <li key={l.id} className="grid gap-4 border-t border-rule pt-5 sm:grid-cols-[150px_minmax(0,1fr)]">
                <div className="grid content-start gap-2">
                  <img src={l.dataUrl} alt={l.name} className="h-32 w-full rounded-[3px] border border-rule bg-wash object-contain p-2" />
                  <p className="text-sm font-semibold">{l.kind === "logotipo" ? "Logotipo" : "Imagen de marca"}</p>
                  <p className="truncate text-sm text-soft" title={l.name}>{l.name}</p>
                  <Swatches colors={l.palette} />
                </div>
                <div className="grid content-start gap-4">
                  <PlacePicker value={l} options={LOGO_PLACES} onChange={(v) => edit(l.id, v)} />
                  <Choice label="Tamaño relativo" value={l.size} onChange={(size) => edit(l.id, { size })}
                    options={["Pequeño", "Mediano", "Grande"].map((s) => [s, s] as [string, string])} />
                  <Choice label="Apariciones" value={l.times} onChange={(times) => edit(l.id, { times })} options={[["una", "Una sola vez"], ["varias", "Varias veces"]]} />
                  <Choice label="Relación con el diseño" value={l.integration} onChange={(integration) => edit(l.id, { integration })}
                    options={[["independiente", "Elemento independiente"], ["integrado", "Integrado al diseño"]]} />
                  <Check label="Conservar exactamente el original" checked={l.exact} onChange={(exact) => edit(l.id, { exact })} hint="Mismos colores, proporciones, texto y forma." />
                  <Text label="Indicación (opcional)" value={l.note} onChange={(note) => edit(l.id, { note })} placeholder="Colocarlo sobre un fondo blanco" />
                  <div className="flex gap-2">
                    <FileButton onFiles={async (f) => { const [r] = await readAll(f, notify); if (r) edit(l.id, r); }}>Reemplazar</FileButton>
                    <Button variant="quiet" onClick={() => patch((p) => ({ logos: p.logos.filter((x) => x.id !== l.id) }))}>Eliminar</Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function ColorsPanel({ c, patch }: PanelProps) {
  const setColor = (i: number, v: Partial<Config["palette"][number]>) => patch({ palette: c.palette.map((p, k) => (k === i ? { ...p, ...v } : p)) });
  const derived = c.colorSource === "imagenes" ? c.images : c.colorSource === "logo" ? c.logos : [];
  const opts = (a: string[]) => a.map((x) => [x, x] as [string, string]);
  return (
    <div className="grid gap-6">
      <Choice label="Origen de los colores" value={c.colorSource} onChange={(colorSource) => patch({ colorSource })}
        options={[["tema", "Sugeridos por la temática"], ["manual", "Elegidos a mano"], ["imagenes", "Tomados de las imágenes"], ["logo", "Basados en el logotipo"]]} />
      {c.colorSource === "manual" && (
        <div className="grid gap-2">
          {c.palette.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="color" aria-label={`Color ${i + 1}`} value={p.hex} onChange={(e) => setColor(i, { hex: e.target.value })} className="h-10 w-14 shrink-0 cursor-pointer rounded-[3px] border border-field bg-white p-1" />
              <code className="w-20 shrink-0 text-sm uppercase">{p.hex}</code>
              <input aria-label={`Uso del color ${i + 1}`} value={p.role} onChange={(e) => setColor(i, { role: e.target.value })} placeholder="Detalles" className="control" />
              <Button variant="quiet" className="px-1" onClick={() => patch({ palette: c.palette.filter((_, k) => k !== i) })}>Eliminar</Button>
            </div>
          ))}
          <div><Button disabled={c.palette.length >= 10} onClick={() => patch({ palette: [...c.palette, { hex: "#e0a526", role: "" }] })}>Agregar color</Button></div>
        </div>
      )}
      {(c.colorSource === "imagenes" || c.colorSource === "logo") && (
        derived.length
          ? <div className="grid gap-1.5"><p className="text-sm text-soft">Colores dominantes detectados</p><Swatches colors={[...new Set(derived.flatMap((d) => d.palette))].slice(0, 8)} /></div>
          : <p className="text-sm font-medium text-red">{c.colorSource === "logo" ? "Carga un logotipo en el apartado 7" : "Carga imágenes en el apartado 4"} para tomar sus colores.</p>
      )}
      <Choice label="Luminosidad" value={c.tone} options={opts(TONES)} onChange={(tone) => patch({ tone })} />
      <Choice label="Estilo" value={c.visualStyle} options={opts(VISUAL_STYLES)} onChange={(visualStyle) => patch({ visualStyle })} />
      <Choice label="Encabezados de los meses" value={c.headerColors} onChange={(headerColors) => patch({ headerColors })}
        options={[["uniforme", "Estilo uniforme"], ["diferentes", "Un color por mes"]]} />
      <div>
        <Check label="Destacar sábados y domingos" checked={c.highlightWeekend} onChange={(highlightWeekend) => patch({ highlightWeekend })} />
        <Check label="Diferenciar los días festivos" checked={c.highlightHolidays} onChange={(highlightHolidays) => patch({ highlightHolidays })}
          hint={c.elements.holidays ? undefined : "Se aplica al activar los feriados en el apartado 10."} />
      </div>
      <Choice label="Tipografía" value={c.typography} options={opts(TYPOGRAPHIES)} onChange={(typography) => patch({ typography })} />
      <Check label="Letras grandes y legibles" checked={c.largeText} onChange={(largeText) => patch({ largeText })} />
      <Text label="Indicaciones sobre el texto (opcional)" value={c.typeNote} onChange={(typeNote) => patch({ typeNote })} placeholder="Nombres de los meses en mayúsculas" />
    </div>
  );
}

export function FormatPanel({ c, patch }: PanelProps) {
  const f = formatSpec(c);
  const dim = (label: string, key: "customW" | "customH") => (
    <Field label={label}>
      {(id) => <input id={id} type="number" min={1} value={c[key] || ""} onChange={(e) => patch({ [key]: Math.max(0, Number(e.target.value)) })}
        onBlur={() => c[key] < 1 && patch({ [key]: 100 })} className="control" />}
    </Field>
  );
  return (
    <div className="grid gap-6">
      <Choice label="Tamaño" value={c.size} onChange={(size) => patch({ size })} options={Object.entries(SIZES).map(([k, s]) => [k, s.label] as [string, string])} />
      {c.size === "custom" && (
        <div className="grid max-w-md grid-cols-3 gap-3">
          {dim("Ancho", "customW")}
          {dim("Alto", "customH")}
          <Select label="Unidad" value={c.customUnit} options={["mm", "px"]} onChange={(v) => patch({ customUnit: v as "mm" | "px" })} />
        </div>
      )}
      <Choice label="Orientación" value={c.orientation} onChange={(orientation) => patch({ orientation })} options={[["vertical", "Vertical"], ["horizontal", "Horizontal"]]} />
      <p className="tabular-nums">
        {f.w} × {f.h} {f.unit}{f.unit === "mm" && `, ${f.pxW} × ${f.pxH} px a 300 ppp`}
      </p>
      {c.orientation === "horizontal" && c.layout === "3x4" && (
        <div className="flex flex-wrap items-center gap-3 rounded-[3px] bg-wash p-4">
          <p className="min-w-0 flex-1 basis-60">En horizontal, los meses se aprovechan mejor en 4 columnas por 3 filas.</p>
          <Button onClick={() => patch({ layout: "4x3" })}>Usar 4 × 3</Button>
        </div>
      )}
      {c.size === "tarjeta" && <p className="text-sm font-medium text-red">Con doce meses en una tarjeta, los números quedan muy pequeños al imprimir.</p>}
      <Choice label="Presentación" value={c.usage} options={USAGES.map((u) => [u, u] as [string, string])} onChange={(usage) => patch({ usage })} />
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">Destino del diseño</legend>
        {PURPOSES.map((p) => (
          <Check key={p} label={p} checked={c.purposes.includes(p)}
            onChange={(v) => patch({ purposes: v ? PURPOSES.filter((x) => x === p || c.purposes.includes(x)) : c.purposes.filter((x) => x !== p) })} />
        ))}
      </fieldset>
    </div>
  );
}

const MODULES: Partial<Record<ElementKey, StepId>> = { images: "images", phrases: "phrases", logo: "logos", contact: "contact" };
const TEXT_HINTS: Record<TextKey, string> = {
  title: "Almanaque 2027", companyName: "ZyberSoft", adText: "Service integral con garantía", extraInfo: "Abierto de lunes a sábado",
  dedication: "Para la familia Gómez", thanks: "Gracias por acompañarnos un año más",
};

function DatesEditor({ c, patch, kind }: PanelProps & { kind: "feriado" | "especial" }) {
  const [day, setDay] = useState("1");
  const [month, setMonth] = useState("0");
  const [label, setLabel] = useState("");
  const [every, setEvery] = useState(true);
  const items = c.dates.filter((d) => d.kind === kind).sort((a, b) => a.month - b.month || a.day - b.day);
  // En fechas anuales se admite el 29 de febrero aunque el año actual no lo tenga.
  const maxDay = every && month === "1" ? 29 : daysInMonth(c.year, Number(month));
  const valid = /^\d+$/.test(day) && Number(day) >= 1 && Number(day) <= maxDay;
  return (
    <div className="grid gap-3">
      <form className="grid grid-cols-[5rem_minmax(0,1fr)] items-end gap-2 sm:grid-cols-[4.5rem_9rem_minmax(0,1fr)_auto]" onSubmit={(e) => {
        e.preventDefault();
        if (!valid || !label.trim()) return;
        patch((p) => ({ dates: [...p.dates, { id: uid(), day: Number(day), month: Number(month), label: label.trim(), kind, everyYear: every, year: p.year }] }));
        setLabel("");
      }}>
        <Text label="Día" value={day} onChange={setDay} />
        <Select label="Mes" value={month} options={MONTHS.map((m, i) => [String(i), m] as [string, string])} onChange={setMonth} />
        <Text className="col-span-2 sm:col-span-1" label="Nombre" value={label} onChange={setLabel} placeholder={kind === "feriado" ? "Aniversario de la ciudad" : "Cumpleaños de Ana"} />
        <Button type="submit" className="min-h-[2.6rem]" disabled={!valid || !label.trim()}>Agregar</Button>
      </form>
      {!valid && <p role="alert" className="text-sm font-medium text-red">{MONTHS[Number(month)]} tiene {maxDay} días.</p>}
      <Check label="Se repite todos los años" checked={every} onChange={setEvery} hint={every ? undefined : `Solo se mostrará en ${c.year}.`} />
      {items.length > 0 && (
        <ul className="border-t border-rule">
          {items.map((d) => {
            const missing = d.day > daysInMonth(c.year, d.month) || (!d.everyYear && d.year !== c.year);
            return (
              <li key={d.id} className="flex items-center justify-between gap-3 border-b border-rule py-1">
                <span className="min-w-0"><b className="tabular-nums">{d.day} de {MONTHS[d.month].toLowerCase()}</b> {d.label}
                  <span className="text-sm text-soft">{!d.everyYear && ` (solo ${d.year})`}{missing && `, no aparece en ${c.year}`}</span></span>
                <Button variant="quiet" onClick={() => patch((p) => ({ dates: p.dates.filter((x) => x.id !== d.id) }))}>Eliminar</Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function ElementsPanel(props: PanelProps) {
  const { c, patch, go } = props;
  return (
    <ul className="border-t border-rule">
      {ELEMENT_INFO.map((e) => {
        const on = c.elements[e.key];
        const step = MODULES[e.key];
        const tk = e.key in c.texts ? (e.key as TextKey) : null;
        return (
          <li key={e.key} className="border-b border-rule py-1.5">
            <div className="flex items-center justify-between gap-3">
              <Check label={<span className={on ? "font-semibold" : ""}>{e.label}</span>} checked={on} onChange={(v) => setElement(patch, e.key, v)} />
              {on && step && <Button variant="quiet" onClick={() => go(step)}>Configurar</Button>}
            </div>
            {on && tk && (
              <div className="grid gap-3 pb-4 pt-1 sm:grid-cols-2 sm:pl-7">
                <Text label="Texto" value={c.texts[tk].text} placeholder={TEXT_HINTS[tk]} onChange={(text) => patch({ texts: { ...c.texts, [tk]: { ...c.texts[tk], text } } })} />
                <PlacePicker value={c.texts[tk]} options={PLACES} onChange={(v) => patch({ texts: { ...c.texts, [tk]: { ...c.texts[tk], ...v } } })} />
              </div>
            )}
            {on && e.key === "holidays" && (
              <div className="grid gap-4 pb-4 pt-1 sm:pl-7">
                <Check label="Calcular los feriados nacionales de Argentina" checked={c.argentina} onChange={(argentina) => patch({ argentina })}
                  hint="Según la Ley 27.399, vigente desde 2017. Los decretos y días puente pueden cambiar cada año: compáralos con el calendario oficial." />
                {c.argentina && (
                  <ul className="columns-1 gap-6 sm:columns-2">
                    {argentinaHolidays(c.year).map((h) => (
                      <li key={h.id} className="break-inside-avoid text-sm">
                        <Check className="py-1" label={<><b className="tabular-nums">{h.day} {MONTHS[h.month].slice(0, 3).toLowerCase()}</b> {h.label}</>} checked={!c.excludedHolidays.includes(h.id)}
                          onChange={(v) => patch({ excludedHolidays: v ? c.excludedHolidays.filter((x) => x !== h.id) : [...c.excludedHolidays, h.id] })} />
                      </li>
                    ))}
                  </ul>
                )}
                <DatesEditor {...props} kind="feriado" />
              </div>
            )}
            {on && e.key === "specialDates" && <div className="pb-4 pt-1 sm:pl-7"><DatesEditor {...props} kind="especial" /></div>}
          </li>
        );
      })}
    </ul>
  );
}

async function downloadTemplate(c: Config, notify: (m: string) => void) {
  try {
    download(await renderTemplate(c), templateName(c));
    notify("Plantilla descargada.");
  } catch {
    notify("No se pudo crear la imagen en este navegador.");
  }
}

export function PreviewPanel({ c, notify, onOtherYear, onGenerate }: PanelProps & { onOtherYear: () => void; onGenerate: () => void }) {
  const [zones, setZones] = useState(true);
  const check = useMemo(() => verifyYear(c.year, c.weekStart), [c.year, c.weekStart]);
  const marks = activeMarks(c);
  return (
    <div className="grid gap-5">
      <p className={`max-w-prose ${check.ok ? "" : "font-semibold text-red"}`}>
        {check.ok
          ? `Las ${check.checked} fechas de ${c.year} coinciden con un segundo cálculo independiente.`
          : `La verificación falló después de ${check.checked} fechas. No uses este calendario.`}{" "}
        Esta es la estructura real, no el diseño final: la IA aplicará la estética sobre ella.
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button variant="primary" onClick={onGenerate}>Generar prompt maestro</Button>
        <Button onClick={onOtherYear}>Generar otro año</Button>
        <Button onClick={() => downloadTemplate(c, notify)}>Descargar en PNG</Button>
        <Check label="Mostrar zonas reservadas" checked={zones} onChange={setZones} />
      </div>
      <div className="overflow-x-auto border border-rule" tabIndex={0} role="region" aria-label={`Calendario ${c.year}`}>
        <div className="min-w-[620px]"><CalendarSheet config={c} zones={zones} /></div>
      </div>
      {marks.length > 0 && (
        <div>
          <h3 className="mb-2 font-bold text-ink">Fechas señaladas</h3>
          <ul className="columns-1 gap-8 sm:columns-2">
            {marks.map((m, i) => (
              <li key={i} className="break-inside-avoid py-0.5">
                <b className={m.kind === "feriado" ? "text-red" : "text-ink"}>{m.day} de {MONTHS[m.month].toLowerCase()}</b>, {WEEKDAYS[weekday(c.year, m.month, m.day)].toLowerCase()}: {m.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function PromptPanel({ c, patch, go, notify, prompt, stale, onGenerate, onOtherYear }: PanelProps & { prompt: string; stale: boolean; onGenerate: () => void; onOtherYear: () => void }) {
  const warnings = getWarnings(c);
  const files = attachments(c);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="grid min-w-0 content-start gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={!prompt || stale ? "primary" : "plain"} onClick={onGenerate}>{prompt && stale ? "Actualizar prompt" : "Generar prompt maestro"}</Button>
          {prompt && (
            <>
              <Button variant={stale ? "plain" : "primary"} onClick={async () => notify((await copyText(prompt)) ? "Prompt copiado." : "No se pudo copiar. Selecciona el texto y usa Ctrl+C.")}>Copiar prompt</Button>
              <Button onClick={() => { download(new Blob(["\ufeff" + prompt], { type: "text/plain;charset=utf-8" }), promptFilename(c)); notify("Prompt descargado."); }}>Descargar TXT</Button>
            </>
          )}
        </div>
        {prompt && stale && <p role="status" className="font-medium text-red">La configuración cambió. Actualiza el prompt antes de copiarlo.</p>}
        {prompt ? (
          <>
            <textarea readOnly aria-label="Prompt maestro" value={prompt} className="control h-[65vh] resize-y whitespace-pre-wrap p-4 font-mono text-[13px] leading-relaxed" />
            <p className="text-sm tabular-nums text-soft">{prompt.length.toLocaleString("es")} caracteres</p>
          </>
        ) : (
          <div className="rounded-[3px] border border-rule bg-wash p-6">
            <p className="max-w-prose">El prompt reunirá las fechas exactas de {c.year}, tu diseño, los textos elegidos y todo lo que debe quedar fuera.</p>
          </div>
        )}
      </div>
      <div className="grid content-start gap-6">
        {warnings.length > 0 && (
          <section>
            <h3 className="mb-1 font-bold text-red">Para revisar</h3>
            <ul className="border-t border-rule">
              {warnings.map((w, i) => (
                <li key={i} className="flex items-start justify-between gap-2 border-b border-rule py-1.5 text-sm">
                  <span className="py-1.5">{w.text}</span>
                  <Button variant="quiet" className="px-1" onClick={() => go(w.step)}>Revisar</Button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <Choice label="Detalle de las fechas" value={c.detail} onChange={(detail) => patch({ detail })} options={[["completo", "Cuadrículas completas"], ["compacto", "Resumen por mes"]]} />
        <Text label="Instrucciones adicionales (opcional)" rows={3} value={c.extraInstructions} onChange={(extraInstructions) => patch({ extraInstructions })} placeholder="Dejar un espacio en blanco para perforar arriba" />
        <section>
          <h3 className="font-bold text-ink">Archivos para adjuntar a la IA</h3>
          <Check label="Incluir la plantilla de fechas" checked={c.attachTemplate} onChange={(attachTemplate) => patch({ attachTemplate })} hint="Ayuda a la IA a colocar cada número en su lugar." />
          {files.length > 0 && (
            <ol className="mt-1 border-t border-rule">
              {files.map((f) => (
                <li key={f.ref} className="flex items-center gap-3 border-b border-rule py-2 text-sm">
                  {f.dataUrl && <img src={f.dataUrl} alt="" className="size-10 shrink-0 rounded-[2px] bg-wash object-contain" />}
                  <span className="min-w-0 flex-1"><b className="block">{f.ref}</b><span className="block truncate text-soft" title={f.name}>{f.name}</span></span>
                  {!f.dataUrl && <Button onClick={() => downloadTemplate(c, notify)}>Descargar</Button>}
                </li>
              ))}
            </ol>
          )}
        </section>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => go("preview")}>Ver calendario</Button>
          <Button onClick={onOtherYear}>Generar otro año</Button>
        </div>
      </div>
    </div>
  );
}
