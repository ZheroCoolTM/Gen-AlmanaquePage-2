import { useEffect, useState } from "react";
import { ABS_MAX_YEAR, ABS_MIN_YEAR, isLeap, WEEKDAYS, weekday } from "../lib/calendar";
import { readImage } from "../lib/image";
import type { StepId } from "../lib/prompt";
import { ASPECTS, detectThemes, THEMES } from "../lib/themes";
import {
  CONTACT_PLACES, IMAGE_PLACES, IMAGE_ROLES, LAYOUTS, newImage, newPhrase, PLACES, uid,
  type Config, type ImageItem, type Phrase,
} from "../lib/types";
import { Activate, Button, Check, Choice, Field, FileButton, PlacePicker, Select, Swatches, Text } from "./ui";

export type Patch = (p: Partial<Config> | ((c: Config) => Partial<Config>)) => void;
export interface PanelProps {
  c: Config;
  patch: Patch;
  go: (s: StepId) => void;
  notify: (msg: string) => void;
}

export const setElement = (patch: Patch, key: keyof Config["elements"], on: boolean) =>
  patch((c) => ({ elements: { ...c.elements, [key]: on } }));

export async function readAll(files: File[], notify: (m: string) => void) {
  const ok = [];
  const failed: string[] = [];
  for (const f of files) {
    try {
      ok.push(await readImage(f));
    } catch {
      failed.push(f.name);
    }
  }
  if (failed.length) notify(`No se pudo leer ${failed.join(", ")}. Usa JPG, PNG, WebP o SVG.`);
  return ok;
}

/** Campo numérico que solo confirma valores válidos. */
function NumberField({ label, value, min, max, onCommit, big, id }: { label: string; value: number; min: number; max: number; onCommit: (n: number) => void; big?: boolean; id?: string }) {
  const [raw, setRaw] = useState(String(value));
  useEffect(() => setRaw(String(value)), [value]);
  const n = Number(raw);
  const valid = /^\d+$/.test(raw) && n >= min && n <= max;
  return (
    <Field label={label} error={valid ? undefined : `Escribe un año entre ${min} y ${max}.`}>
      {(auto) => (
        <input id={auto} data-year={id} inputMode="numeric" value={raw} aria-invalid={!valid}
          onChange={(e) => {
            const v = e.target.value.trim();
            setRaw(v);
            const k = Number(v);
            if (/^\d+$/.test(v) && k >= min && k <= max) onCommit(k);
          }}
          onBlur={() => !valid && setRaw(String(value))}
          className={big ? "control wide h-24 text-center text-6xl font-extrabold tabular-nums text-ink sm:text-7xl" : "control tabular-nums"} />
      )}
    </Field>
  );
}

export function YearPanel({ c, patch }: PanelProps) {
  const set = (year: number) => patch({ year });
  return (
    <div className="grid gap-6">
      <div className="max-w-md">
        <NumberField big id="main" label="Año del almanaque" value={c.year} min={c.minYear} max={c.maxYear} onCommit={set} />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button disabled={c.year <= c.minYear} onClick={() => set(c.year - 1)}>Año anterior</Button>
          <Button disabled={c.year >= c.maxYear} onClick={() => set(c.year + 1)}>Año siguiente</Button>
        </div>
      </div>
      <p className="max-w-prose">
        {c.year} {isLeap(c.year) ? "es bisiesto y tiene 366 días" : "tiene 365 días"}. Empieza en {WEEKDAYS[weekday(c.year, 0, 1)].toLowerCase()} y
        termina en {WEEKDAYS[weekday(c.year, 11, 31)].toLowerCase()}. Al cambiar de año se conserva todo el diseño.
      </p>
      <details className="border-t border-rule pt-4">
        <summary className="font-semibold text-ink">Rango de años permitido</summary>
        <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
          <NumberField label="Desde" value={c.minYear} min={ABS_MIN_YEAR} max={c.year} onCommit={(minYear) => patch({ minYear })} />
          <NumberField label="Hasta" value={c.maxYear} min={c.year} max={ABS_MAX_YEAR} onCommit={(maxYear) => patch({ maxYear })} />
        </div>
      </details>
    </div>
  );
}

export function StructurePanel({ c, patch }: PanelProps) {
  return (
    <div className="grid gap-6">
      <Choice label="La semana empieza el" value={c.weekStart} onChange={(weekStart) => patch({ weekStart })} options={[["mon", "Lunes"], ["sun", "Domingo"]]} />
      <Choice label="Distribución de los meses" value={c.layout} onChange={(layout) => patch({ layout })}
        options={LAYOUTS.map((l) => [l, `${l[0]} columnas × ${l[2]} filas`] as [string, string])} />
      <Check label="Numerar las semanas" checked={c.elements.weekNumbers} onChange={(v) => setElement(patch, "weekNumbers", v)}
        hint={c.weekStart === "mon" ? "Numeración ISO 8601." : "La semana 1 es la que contiene el 1 de enero."} />
    </div>
  );
}

export function ThemePanel({ c, patch }: PanelProps) {
  const found = detectThemes(c.theme);
  const setDir = (k: string, v: string) => patch({ direction: { ...c.direction, [k]: v } });
  return (
    <div className="grid gap-6">
      <Text label="Personalización del diseño" rows={5} value={c.theme} onChange={(theme) => patch({ theme })}
        placeholder="Almanaque para un taller mecánico, con un auto clásico rojo arriba y fondo de metal claro"
        hint="Describe el estilo, los objetos, los colores y el ambiente que imaginas." />
      <div>
        <h3 className="mb-1.5 text-sm font-semibold">Empezar con un ejemplo</h3>
        <div className="flex flex-wrap gap-1.5">
          {THEMES.map((t) => (
            <Button key={t.name} className="font-medium" onClick={() => patch((p) => {
              const isExample = THEMES.some((x) => x.example === p.theme);
              return { theme: !p.theme.trim() || isExample ? t.example : `${p.theme.trim()} ${t.example}` };
            })}>{t.name}</Button>
          ))}
        </div>
      </div>
      <details className="border-t border-rule pt-4">
        <summary className="font-semibold text-ink">Ajustar cada aspecto visual</summary>
        <p className="mt-2 max-w-prose text-sm text-soft">
          {found.length
            ? `Temática reconocida: ${found[0].name.toLowerCase()}. Los campos vacíos usan la propuesta que se ve en gris.`
            : "Los campos vacíos se dejan a criterio de la IA, según tu descripción."}
        </p>
        <div className="mt-4 grid gap-4">
          {ASPECTS.map((a) => (
            <Text key={a.key} label={a.label} rows={2} value={c.direction[a.key]} onChange={(v) => setDir(a.key, v)}
              placeholder={found[0]?.direction[a.key] ?? "A criterio de la IA"} />
          ))}
        </div>
      </details>
    </div>
  );
}

export function ImagesPanel({ c, patch, notify }: PanelProps) {
  const [over, setOver] = useState(false);
  const add = async (files: File[]) => {
    const read = await readAll(files, notify);
    if (!read.length) return;
    patch((p) => ({
      images: [...p.images, ...read.map((r, i) => newImage({ ...r, role: p.images.length + i ? "Imagen secundaria" : IMAGE_ROLES[0], use: p.images.length + i ? "referencia" : "directa" }))],
      elements: { ...p.elements, images: true },
    }));
  };
  const edit = (id: string, v: Partial<ImageItem>) => patch((p) => ({ images: p.images.map((i) => (i.id === id ? { ...i, ...v } : i)) }));
  const replace = async (id: string, files: File[]) => {
    const [r] = await readAll(files.slice(0, 1), notify);
    if (r) edit(id, r);
  };
  return (
    <div className="grid gap-5">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); add([...e.dataTransfer.files]); }}
        className={`grid justify-items-start gap-3 rounded-[3px] border-2 border-dashed p-5 ${over ? "border-red bg-white" : "border-field bg-wash"}`}
      >
        <p>Arrastra imágenes aquí o elígelas desde tu equipo. Se quedan en este navegador.</p>
        <FileButton multiple variant="primary" onFiles={add}>Agregar imágenes</FileButton>
      </div>
      {c.images.length > 0 && (
        <Activate label="Usar estas imágenes en el almanaque" on={c.elements.images} onChange={(v) => setElement(patch, "images", v)}
          off="Están guardadas, pero el prompt indicará que no se usen." />
      )}
      <ul className="grid gap-6">
        {c.images.map((im, i) => (
          <li key={im.id} className="grid gap-4 border-t border-rule pt-5 sm:grid-cols-[150px_minmax(0,1fr)]">
            <div className="grid content-start gap-2">
              <img src={im.dataUrl} alt={im.name} className="h-32 w-full rounded-[3px] border border-rule bg-wash object-contain" />
              <p className="text-sm font-semibold">Imagen {i + 1}</p>
              <p className="truncate text-sm text-soft" title={im.name}>{im.name}</p>
              <Swatches colors={im.palette} />
            </div>
            <div className="grid content-start gap-3">
              <Select label="Función" value={im.role} options={IMAGE_ROLES}
                onChange={(role) => edit(im.id, { role, ...(role === "Logotipo empresarial" ? { use: "exacta" } : role === "Referencia de estilo" ? { use: "referencia" } : {}) })} />
              <Select label="Cómo debe usarla la IA" value={im.use} onChange={(v) => edit(im.id, { use: v as ImageItem["use"] })}
                options={[["referencia", "Solo como referencia estética"], ["directa", "Incorporarla al diseño"], ["exacta", "Reproducirla exactamente"]]} />
              {im.use !== "referencia" && <PlacePicker value={im} options={IMAGE_PLACES} onChange={(v) => edit(im.id, v)} />}
              <Text label="Indicación (opcional)" value={im.note} onChange={(note) => edit(im.id, { note })} placeholder="Recortar el fondo y dejar solo el auto" />
              <div className="flex flex-wrap gap-2">
                <FileButton onFiles={(f) => replace(im.id, f)}>Reemplazar</FileButton>
                <Button variant="quiet" onClick={() => patch((p) => ({ images: p.images.filter((x) => x.id !== im.id) }))}>Eliminar</Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PhrasesPanel({ c, patch }: PanelProps) {
  const edit = (id: string, v: Partial<Phrase>) => patch((p) => ({ phrases: p.phrases.map((x) => (x.id === id ? { ...x, ...v } : x)) }));
  return (
    <div className="grid gap-5">
      <Activate label="Incorporar frases o mensajes" on={c.elements.phrases}
        onChange={(v) => patch((p) => ({ elements: { ...p.elements, phrases: v }, phrases: p.phrases.length ? p.phrases : [newPhrase()] }))}
        off="El prompt indicará que no se agreguen frases ni textos reflexivos." />
      {c.elements.phrases && (
        <>
          <ul className="grid gap-6">
            {c.phrases.map((p, i) => (
              <li key={p.id} className="grid gap-3 border-t border-rule pt-4 first:border-0 first:pt-0">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-ink">Mensaje {i + 1} de {c.phrases.length}</h3>
                  {c.phrases.length > 1 && <Button variant="quiet" onClick={() => patch((q) => ({ phrases: q.phrases.filter((x) => x.id !== p.id) }))}>Eliminar</Button>}
                </div>
                <Text label="Texto exacto" rows={2} value={p.text} onChange={(text) => edit(p.id, { text })} placeholder="Cada día es una página en blanco" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <PlacePicker value={p} options={PLACES} onChange={(v) => edit(p.id, v)} />
                  <Select label="Importancia" value={p.importance} options={["Protagonista", "Secundaria", "Discreta"]} onChange={(importance) => edit(p.id, { importance })} />
                </div>
                <Text label="Estilo del texto" value={p.style} onChange={(style) => edit(p.id, { style })} placeholder="Tipografía elegante, buena legibilidad" />
                <Choice label="Posición" value={p.position} options={[["fija", "Fija"], ["decorativa", "Decorativa"]]} onChange={(position) => edit(p.id, { position })} />
              </li>
            ))}
          </ul>
          <div><Button onClick={() => patch((p) => ({ phrases: [...p.phrases, newPhrase()] }))}>Agregar otro mensaje</Button></div>
        </>
      )}
    </div>
  );
}

const PLACEHOLDERS: Record<string, string> = {
  "Correo electrónico": "contacto@empresa.com",
  "Página web": "www.empresa.com",
  "Redes sociales": "Instagram @empresa",
  "Cargo o profesión": "Técnico electricista",
};

export function ContactPanel({ c, patch }: PanelProps) {
  const edit = (id: string, v: Partial<Config["contact"][number]>) => patch((p) => ({ contact: p.contact.map((f) => (f.id === id ? { ...f, ...v } : f)) }));
  return (
    <div className="grid gap-5">
      <Activate label="Incorporar datos de contacto" on={c.elements.contact} onChange={(v) => setElement(patch, "contact", v)}
        off="El prompt indicará que no se agregue información personal." />
      {c.elements.contact && (
        <>
          <PlacePicker label="Dónde se muestran" value={c.contactPlace} options={CONTACT_PLACES} onChange={(contactPlace) => patch({ contactPlace })} />
          <div>
            <h3 className="mb-1 text-sm font-semibold">Datos que se muestran</h3>
            <ul className="border-t border-rule">
              {c.contact.map((f) => (
                <li key={f.id} className="grid items-center gap-x-3 gap-y-2 border-b border-rule py-1.5 sm:min-h-14 sm:grid-cols-[210px_minmax(0,1fr)]">
                  {f.extra ? (
                    <div className="flex items-center gap-2.5">
                      <input type="checkbox" aria-label={`Mostrar ${f.label || "otro dato"}`} checked={f.on} onChange={(e) => edit(f.id, { on: e.target.checked })} className="size-[18px] shrink-0 accent-ink" />
                      <input aria-label="Nombre del dato" value={f.label} onChange={(e) => edit(f.id, { label: e.target.value })} placeholder="Horario" className="control" />
                    </div>
                  ) : (
                    <Check label={f.label} checked={f.on} onChange={(on) => edit(f.id, { on })} />
                  )}
                  {f.on && (
                    <div className="flex items-center gap-2">
                      <input aria-label={f.label || "Contenido del dato"} value={f.value} onChange={(e) => edit(f.id, { value: e.target.value })} placeholder={PLACEHOLDERS[f.label]} className="control" />
                      {f.extra && <Button variant="quiet" className="px-1" onClick={() => patch((p) => ({ contact: p.contact.filter((x) => x.id !== f.id) }))}>Eliminar</Button>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div><Button onClick={() => patch((p) => ({ contact: [...p.contact, { id: uid(), label: "", on: true, value: "", extra: true }] }))}>Agregar otro dato</Button></div>
        </>
      )}
    </div>
  );
}
