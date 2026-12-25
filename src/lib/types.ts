import type { WeekStart } from "./calendar";

export type ElementKey =
  | "title" | "bigYear" | "images" | "phrases" | "logo" | "contact" | "companyName"
  | "adText" | "extraInfo" | "dedication" | "thanks" | "holidays" | "specialDates" | "weekNumbers";

export type TextKey = "title" | "companyName" | "adText" | "extraInfo" | "dedication" | "thanks";

export type AspectKey =
  | "palette" | "typography" | "textures" | "decoration" | "ambience"
  | "headers" | "grid" | "composition" | "extras";

export interface Place {
  place: string;
  custom: string;
}

export interface TextItem extends Place {
  text: string;
}

export interface ImageItem extends Place {
  id: string;
  name: string;
  dataUrl: string;
  palette: string[];
  role: string;
  use: "referencia" | "directa" | "exacta";
  note: string;
}

export interface LogoItem extends Place {
  id: string;
  name: string;
  dataUrl: string;
  palette: string[];
  kind: "logotipo" | "marca";
  times: "una" | "varias";
  size: string;
  exact: boolean;
  integration: "independiente" | "integrado";
  note: string;
}

export interface Phrase extends Place {
  id: string;
  text: string;
  style: string;
  importance: string;
  position: "fija" | "decorativa";
}

export interface ContactField {
  id: string;
  label: string;
  on: boolean;
  value: string;
  extra: boolean;
}

export interface DateItem {
  id: string;
  day: number;
  month: number; // 0-11
  label: string;
  kind: "feriado" | "especial";
  everyYear: boolean;
  year: number;
}

export interface PaletteColor {
  hex: string;
  role: string;
}

export interface Config {
  name: string;
  year: number;
  minYear: number;
  maxYear: number;
  weekStart: WeekStart;
  layout: string;
  theme: string;
  direction: Record<AspectKey, string>;
  elements: Record<ElementKey, boolean>;
  texts: Record<TextKey, TextItem>;
  images: ImageItem[];
  phrases: Phrase[];
  contact: ContactField[];
  contactPlace: Place;
  logos: LogoItem[];
  argentina: boolean;
  excludedHolidays: string[];
  dates: DateItem[];
  colorSource: "tema" | "manual" | "imagenes" | "logo";
  palette: PaletteColor[];
  tone: string;
  visualStyle: string;
  headerColors: "uniforme" | "diferentes";
  highlightWeekend: boolean;
  highlightHolidays: boolean;
  typography: string;
  largeText: boolean;
  typeNote: string;
  size: string;
  orientation: "vertical" | "horizontal";
  customW: number;
  customH: number;
  customUnit: "mm" | "px";
  usage: string;
  purposes: string[];
  attachTemplate: boolean;
  detail: "completo" | "compacto";
  extraInstructions: string;
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export const AUTO_PLACE = "Donde mejor funcione, sin tocar el calendario";
export const CUSTOM_PLACE = "Ubicación personalizada";

export const PLACES = [
  "Parte superior", "Parte inferior", "Lateral izquierdo", "Lateral derecho",
  "Zona central superior", "Zona central inferior", "Espacio libre dentro de la composición", CUSTOM_PLACE,
];
export const IMAGE_PLACES = [
  AUTO_PLACE, "Parte superior", "Parte inferior", "Lateral izquierdo", "Lateral derecho",
  "Fondo de toda la composición", "Encabezados de los meses", CUSTOM_PLACE,
];
export const CONTACT_PLACES = [
  "Encabezado", "Pie del almanaque", "Lateral izquierdo", "Lateral derecho", "Zona inferior",
  "Sector publicitario", "Espacio independiente", CUSTOM_PLACE,
];
export const LOGO_PLACES = [
  "Parte superior izquierda", "Parte superior central", "Parte superior derecha",
  "Parte inferior izquierda", "Parte inferior central", "Parte inferior derecha",
  "Lateral izquierdo", "Lateral derecho", CUSTOM_PLACE,
];
export const IMAGE_ROLES = [
  "Imagen principal del almanaque", "Fondo decorativo", "Referencia de estilo", "Logotipo empresarial",
  "Imagen de un producto", "Fotografía de un automóvil", "Imagen para decoración de los meses",
  "Imagen secundaria", "Elemento gráfico de marca",
];
export const LAYOUTS = ["3x4", "4x3", "2x6", "6x2"];
export const SIZES: Record<string, { label: string; w: number; h: number }> = {
  a4: { label: "A4", w: 210, h: 297 },
  a3: { label: "A3", w: 297, h: 420 },
  carta: { label: "Carta", w: 216, h: 279 },
  afiche: { label: "Afiche", w: 500, h: 700 },
  tarjeta: { label: "Tarjeta comercial", w: 55, h: 90 },
  custom: { label: "Personalizado", w: 0, h: 0 },
};
export const USAGES = ["Almanaque de pared", "Almanaque de escritorio", "Sin soporte definido"];
export const PURPOSES = [
  "Alta resolución", "Diseño para impresión", "Diseño para pantalla",
  "Diseño para publicidad", "Diseño para presentación empresarial",
];
export const TONES = ["Según el diseño", "Colores claros", "Colores oscuros"];
export const VISUAL_STYLES = ["Según la temática", "Elegante", "Comercial", "Artístico", "Futurista", "Clásico"];
export const TYPOGRAPHIES = ["Según la temática", "Clásica", "Moderna", "Decorativa", "Corporativa"];

export const ELEMENT_INFO: { key: ElementKey; label: string; exclude: string }[] = [
  { key: "title", label: "Título general", exclude: "título general" },
  { key: "bigYear", label: "Año destacado", exclude: "año en tamaño destacado (el año solo puede acompañar al nombre de cada mes)" },
  { key: "images", label: "Imágenes de referencia y decorativas", exclude: "imágenes o fotografías aportadas por el usuario" },
  { key: "phrases", label: "Frases y mensajes", exclude: "frases, mensajes o textos reflexivos" },
  { key: "logo", label: "Logotipo o marca", exclude: "logotipos, isotipos o marcas de cualquier tipo" },
  { key: "contact", label: "Datos de contacto", exclude: "datos de contacto o información personal" },
  { key: "companyName", label: "Nombre de la empresa", exclude: "nombre de empresa como elemento independiente" },
  { key: "adText", label: "Texto publicitario", exclude: "texto publicitario, precios, ofertas o eslóganes" },
  { key: "extraInfo", label: "Información adicional", exclude: "información adicional" },
  { key: "dedication", label: "Zona de dedicatoria", exclude: "zona de dedicatoria" },
  { key: "thanks", label: "Mensaje de agradecimiento", exclude: "mensaje de agradecimiento" },
  { key: "holidays", label: "Feriados", exclude: "feriados: no marcar ninguna fecha como festiva" },
  { key: "specialDates", label: "Fechas especiales", exclude: "fechas especiales, aniversarios o conmemoraciones" },
  { key: "weekNumbers", label: "Numeración de semanas", exclude: "numeración de semanas" },
];

const CONTACT_LABELS = [
  "Nombre personal", "Nombre de la empresa", "Nombre comercial", "Cargo o profesión", "Teléfono", "WhatsApp",
  "Correo electrónico", "Dirección física", "Página web", "Redes sociales", "CUIT u otro identificador", "Texto personalizado",
];

export const newPhrase = (): Phrase => ({
  id: uid(), text: "", place: "Parte superior", custom: "", style: "", importance: "Secundaria", position: "fija",
});

const text = (place: string): TextItem => ({ text: "", place, custom: "" });

export function defaultConfig(): Config {
  return {
    name: "Almanaque sin título",
    year: new Date().getFullYear() + 1,
    minYear: 1900,
    maxYear: 2100,
    weekStart: "mon",
    layout: "3x4",
    theme: "",
    direction: {
      palette: "", typography: "", textures: "", decoration: "", ambience: "",
      headers: "", grid: "", composition: "", extras: "",
    },
    elements: {
      title: false, bigYear: true, images: false, phrases: false, logo: false, contact: false, companyName: false,
      adText: false, extraInfo: false, dedication: false, thanks: false, holidays: false, specialDates: false, weekNumbers: false,
    },
    texts: {
      title: text("Parte superior"),
      companyName: text("Parte superior"),
      adText: text("Parte inferior"),
      extraInfo: text("Parte inferior"),
      dedication: text("Parte inferior"),
      thanks: text("Parte inferior"),
    },
    images: [],
    phrases: [newPhrase()],
    contact: CONTACT_LABELS.map((label, i) => ({ id: `c${i}`, label, on: false, value: "", extra: false })),
    contactPlace: { place: "Pie del almanaque", custom: "" },
    logos: [],
    argentina: false,
    excludedHolidays: [],
    dates: [],
    colorSource: "tema",
    palette: [
      { hex: "#ffffff", role: "Fondo" },
      { hex: "#1c2a6b", role: "Encabezados" },
      { hex: "#222222", role: "Números" },
      { hex: "#cf1f2b", role: "Domingos y feriados" },
    ],
    tone: TONES[0],
    visualStyle: VISUAL_STYLES[0],
    headerColors: "uniforme",
    highlightWeekend: true,
    highlightHolidays: true,
    typography: TYPOGRAPHIES[0],
    largeText: true,
    typeNote: "",
    size: "a4",
    orientation: "vertical",
    customW: 300,
    customH: 450,
    customUnit: "mm",
    usage: USAGES[0],
    purposes: ["Alta resolución", "Diseño para impresión"],
    attachTemplate: true,
    detail: "completo",
    extraInstructions: "",
  };
}

const IMAGE_TEMPLATE: ImageItem = {
  id: "", name: "imagen", dataUrl: "", palette: [], role: IMAGE_ROLES[0], use: "referencia", note: "", place: AUTO_PLACE, custom: "",
};
const LOGO_TEMPLATE: LogoItem = {
  id: "", name: "logotipo", dataUrl: "", palette: [], kind: "logotipo", times: "una", size: "Mediano", exact: true,
  integration: "independiente", note: "", place: "Parte superior derecha", custom: "",
};

export const newImage = (p: Partial<ImageItem>): ImageItem => ({ ...IMAGE_TEMPLATE, ...p, id: uid() });
export const newLogo = (p: Partial<LogoItem>): LogoItem => ({ ...LOGO_TEMPLATE, ...p, id: uid() });

/** Combina datos externos con una plantilla, descartando tipos que no coinciden. */
function merge<T extends object>(base: T, raw: unknown): T {
  if (!raw || typeof raw !== "object") return base;
  const out = { ...base } as Record<string, unknown>;
  const src = raw as Record<string, unknown>;
  for (const k of Object.keys(out)) {
    const a = out[k];
    const b = src[k];
    if (b === undefined || b === null || Array.isArray(a) !== Array.isArray(b) || typeof a !== typeof b) continue;
    if (Array.isArray(a)) out[k] = b;
    else if (typeof a === "object" && a) out[k] = merge(a as object, b);
    else if (typeof b !== "number" || Number.isFinite(b)) out[k] = b;
  }
  return out as T;
}

const list = <T extends object>(raw: unknown[], template: T): T[] =>
  raw.filter((x) => x && typeof x === "object").map((x) => {
    const item = merge(template, x) as T & { id?: string };
    if ("id" in template && !item.id) item.id = uid();
    return item;
  });

const oneOf = <T,>(value: T, options: readonly T[], fallback: T) => (options.includes(value) ? value : fallback);
const strings = (raw: unknown[]) => raw.filter((x): x is string => typeof x === "string");
const hexes = (raw: unknown[]) => strings(raw).filter((x) => /^#[0-9a-f]{6}$/i.test(x));

export function normalizeConfig(raw: unknown): Config {
  const d = defaultConfig();
  const c = merge(d, raw);
  c.minYear = Math.min(9999, Math.max(1583, Math.round(c.minYear)));
  c.maxYear = Math.min(9999, Math.max(c.minYear, Math.round(c.maxYear)));
  c.year = Math.min(c.maxYear, Math.max(c.minYear, Math.round(c.year)));
  c.weekStart = oneOf(c.weekStart, ["mon", "sun"] as const, "mon");
  c.layout = oneOf(c.layout, LAYOUTS, "3x4");
  c.size = c.size in SIZES ? c.size : "a4";
  c.orientation = oneOf(c.orientation, ["vertical", "horizontal"] as const, "vertical");
  c.colorSource = oneOf(c.colorSource, ["tema", "manual", "imagenes", "logo"] as const, "tema");
  const pic = (x: { dataUrl: string }) => /^data:image\//.test(x.dataUrl);
  c.images = list(c.images, IMAGE_TEMPLATE).filter(pic).map((x) => ({ ...x, palette: hexes(x.palette) }));
  c.logos = list(c.logos, LOGO_TEMPLATE).filter(pic).map((x) => ({ ...x, palette: hexes(x.palette) }));
  c.phrases = list(c.phrases, { ...newPhrase(), id: "" });
  c.contact = list(c.contact, { id: "", label: "Dato", on: false, value: "", extra: true });
  c.dates = list<DateItem>(c.dates, { id: "", day: 1, month: 0, label: "", kind: "especial", everyYear: true, year: c.year })
    .filter((x) => x.month >= 0 && x.month <= 11 && Number.isInteger(x.month) && Number.isInteger(x.day));
  c.palette = list(c.palette, { hex: "#000000", role: "" }).filter((x) => /^#[0-9a-f]{6}$/i.test(x.hex));
  c.excludedHolidays = strings(c.excludedHolidays);
  c.purposes = strings(c.purposes).filter((p) => PURPOSES.includes(p));
  return c;
}
