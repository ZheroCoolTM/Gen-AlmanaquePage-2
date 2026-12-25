import { buildYear, daysInMonth, isLeap, MONTHS, WEEKDAYS, weekday, weekdayOrder } from "./calendar";
import { activeMarks } from "./holidays";
import { slug } from "./storage";
import { ASPECTS, detectThemes } from "./themes";
import { AUTO_PLACE, CUSTOM_PLACE, ELEMENT_INFO, SIZES, type Config, type Place, type TextKey } from "./types";

export type StepId =
  | "year" | "structure" | "theme" | "images" | "phrases" | "contact"
  | "logos" | "colors" | "format" | "elements" | "preview" | "prompt";

export interface Warning {
  text: string;
  step: StepId;
}

const placeText = (p: Place) =>
  p.place === CUSTOM_PLACE ? p.custom.trim() || "a criterio del diseño, fuera de las cuadrículas" : p.place;

const TEXT_LABELS: Record<TextKey, string> = {
  title: "Título general",
  companyName: "Nombre de la empresa",
  adText: "Texto publicitario",
  extraInfo: "Información adicional",
  dedication: "Dedicatoria",
  thanks: "Mensaje de agradecimiento",
};
const TEXT_KEYS = Object.keys(TEXT_LABELS) as TextKey[];

export const templateName = (c: Config) => `plantilla-${c.year}-${c.layout}.png`;

/** Qué contenido opcional está activado y además tiene datos. */
function resolved(c: Config) {
  return {
    phrases: c.elements.phrases ? c.phrases.filter((p) => p.text.trim()) : [],
    contact: c.elements.contact ? c.contact.filter((f) => f.on && f.value.trim()) : [],
    logos: c.elements.logo ? c.logos : [],
    images: c.elements.images ? c.images : [],
    texts: TEXT_KEYS.filter((k) => c.elements[k] && c.texts[k].text.trim()),
    marks: activeMarks(c),
  };
}

export function getWarnings(c: Config): Warning[] {
  const w: Warning[] = [];
  const r = resolved(c);
  if (!c.theme.trim()) w.push({ text: "Falta describir la temática del almanaque.", step: "theme" });
  if (c.elements.images && !c.images.length) w.push({ text: "Las imágenes están activadas, pero no hay ninguna cargada.", step: "images" });
  if (c.elements.phrases && r.phrases.length < Math.max(1, c.phrases.length)) w.push({ text: "Hay mensajes activados sin texto. No se incluirán.", step: "phrases" });
  if (c.elements.contact) {
    if (!c.contact.some((f) => f.on)) w.push({ text: "Los datos de contacto están activados, pero no hay campos marcados.", step: "contact" });
    for (const f of c.contact) if (f.on && !f.value.trim()) w.push({ text: `«${f.label || "Otro dato"}» está marcado sin contenido. No se incluirá.`, step: "contact" });
  }
  if (c.elements.logo && !c.logos.length) w.push({ text: "El logotipo está activado, pero no hay ningún archivo cargado.", step: "logos" });
  for (const k of TEXT_KEYS) if (c.elements[k] && !c.texts[k].text.trim()) w.push({ text: `«${TEXT_LABELS[k]}» está activado sin texto. No se incluirá.`, step: "elements" });
  if (c.elements.holidays && !r.marks.some((m) => m.kind === "feriado")) w.push({ text: "Los feriados están activados, pero no hay ninguno para este año.", step: "elements" });
  if (c.elements.specialDates && !r.marks.some((m) => m.kind === "especial")) w.push({ text: "Las fechas especiales están activadas, pero no hay ninguna para este año.", step: "elements" });
  if (r.marks.some((m) => !m.label)) w.push({ text: "Hay fechas marcadas sin nombre.", step: "elements" });
  if (c.colorSource === "imagenes" && !r.images.length) w.push({ text: "Los colores dependen de las imágenes, pero no hay imágenes en uso.", step: "colors" });
  if (c.colorSource === "logo" && !r.logos.length) w.push({ text: "Los colores dependen del logotipo, pero no hay logotipo en uso.", step: "colors" });
  if (c.colorSource === "manual" && !c.palette.length) w.push({ text: "La paleta manual está vacía.", step: "colors" });
  if (c.size === "tarjeta") w.push({ text: "En una tarjeta comercial los doce meses quedan con números muy pequeños.", step: "format" });
  return w;
}

export function formatSpec(c: Config) {
  const s = SIZES[c.size];
  const custom = c.size === "custom";
  let w = custom ? c.customW : s.w;
  let h = custom ? c.customH : s.h;
  if ((c.orientation === "horizontal") !== w > h) [w, h] = [h, w];
  const unit = custom ? c.customUnit : "mm";
  const px = unit === "px" ? [w, h] : [Math.round((w / 25.4) * 300), Math.round((h / 25.4) * 300)];
  return { label: s.label, w, h, unit, pxW: px[0], pxH: px[1], ratio: (w / h).toFixed(3).replace(".", ",") };
}

/** Lista de archivos en el orden en que el prompt los nombra. */
export function attachments(c: Config): { ref: string; name: string; dataUrl?: string }[] {
  const r = resolved(c);
  const files = [...r.images, ...r.logos].map((f, i) => ({ ref: `Imagen ${i + 1}`, name: f.name, dataUrl: f.dataUrl }));
  return c.attachTemplate ? [{ ref: "Plantilla", name: templateName(c) }, ...files] : files;
}

const uniqueColors = (items: { palette: string[] }[]) =>
  [...new Set(items.flatMap((i) => i.palette))].slice(0, 8).map((h) => h.toUpperCase()).join(", ");

export function buildPrompt(c: Config): string {
  const r = resolved(c);
  const [cols, rows] = c.layout.split("x").map(Number);
  const order = weekdayOrder(c.weekStart);
  const months = buildYear(c.year, c.weekStart);
  const fmt = formatSpec(c);
  const themes = detectThemes(c.theme);
  const wk = c.elements.weekNumbers;
  const out: string[] = [];
  let n = 0;
  const section = (title: string, lines: string[]) => out.push("", `${++n}. ${title.toUpperCase()}`, ...lines);
  const quote = (s: string) => `«${s.trim()}»`;
  const day = (i: number) => WEEKDAYS[i].toLowerCase();

  out.push(`PROMPT MAESTRO: ALMANAQUE ${c.year}`);

  section("Objetivo", [
    `Crear un almanaque ilustrado completo del año ${c.year}, en una única composición que muestre los doce meses, listo para usar como ${c.usage === "Sin soporte definido" ? "pieza gráfica final" : c.usage.toLowerCase()}.`,
    "El idioma de todos los textos es español. Los datos del calendario indicados aquí ya están calculados: deben copiarse, no recalcularse ni interpretarse.",
  ]);

  section("Jerarquía de prioridades", [
    "PRIORIDAD 1: precisión calendárica.",
    "PRIORIDAD 2: legibilidad y organización.",
    "PRIORIDAD 3: elementos expresamente solicitados por el usuario.",
    "PRIORIDAD 4: creatividad y estética visual.",
    "Si dos instrucciones se contradicen, prevalece la de mayor prioridad. La creatividad nunca prevalece sobre la precisión del calendario.",
  ]);

  const names = MONTHS.map((m) => m.toUpperCase());
  section("Estructura obligatoria", [
    `- Año: ${c.year} (${isLeap(c.year) ? "bisiesto, 366 días" : "no bisiesto, 365 días"}). El 1 de enero es ${day(weekday(c.year, 0, 1))} y el 31 de diciembre es ${day(weekday(c.year, 11, 31))}.`,
    `- Los doce meses se distribuyen en ${cols} columnas por ${rows} filas, ordenados de izquierda a derecha y de arriba abajo:`,
    ...Array.from({ length: rows }, (_, i) => `    Fila ${i + 1}: ${names.slice(i * cols, (i + 1) * cols).join(" | ")}`),
    "- Todos los bloques de mes tienen el mismo ancho, la misma alineación y la misma separación.",
    "- Cada mes lleva su nombre como encabezado, una fila con los días de la semana y la cuadrícula de fechas.",
    `- Orden de las columnas en todos los meses: ${order.map((i) => WEEKDAYS[i]).join(" | ")}.`,
    "- Cada mes ocupa solo las semanas que necesita. Las celdas sin fecha quedan vacías, sin números de otros meses.",
    wk
      ? `- Agregar a la izquierda de cada fila el número de semana (columna «Sem»), más pequeño y tenue que las fechas. ${c.weekStart === "mon" ? "Numeración ISO 8601." : "La semana 1 es la que contiene el 1 de enero."}`
      : "- Usar exactamente siete columnas por mes.",
    ...(c.attachTemplate
      ? [`- Se adjunta «${templateName(c)}» con la estructura exacta. Usarla como guía de posición de cada fecha, no como referencia de estilo.`]
      : []),
  ]);

  if (c.detail === "completo") {
    const head = (wk ? "Sem  " : "") + order.map((i) => WEEKDAYS[i].slice(0, 2)).join("  ");
    section("Fechas exactas de cada mes", [
      "Reproducir estas cuadrículas tal cual. «--» es una celda vacía y no debe dibujarse.",
      ...months.flatMap((m) => [
        "",
        `${m.name.toUpperCase()} ${c.year} (${m.length} días, empieza en ${day(m.firstWeekday)}, ${m.weeks.length} semanas)`,
        head,
        ...m.weeks.map((w) =>
          (wk ? String(w.number).padStart(2).padEnd(5) : "") + w.days.map((d) => (d ? String(d).padStart(2) : "--")).join("  "),
        ),
      ]),
    ]);
  } else {
    section("Datos exactos de cada mes", months.map(
      (m) => `- ${m.name}: del 1 al ${m.length}; el día 1 es ${day(m.firstWeekday)} y el ${m.length} es ${day(weekday(c.year, m.index, m.length))}; ${m.weeks.length} semanas.`,
    ));
  }

  const paletteFromElsewhere =
    (c.colorSource === "manual" && c.palette.length > 0) ||
    (c.colorSource === "imagenes" && r.images.length > 0) ||
    (c.colorSource === "logo" && r.logos.length > 0);
  const typoChosen = c.typography !== "Según la temática";
  const direction = ASPECTS.map((a) => {
    const own = c.direction[a.key].trim();
    if (own) return `- ${a.label}: ${own}.`.replace(/\.\.$/, ".");
    if (a.key === "palette" && paletteFromElsewhere) return `- ${a.label}: la indicada en la sección de colores.`;
    if (a.key === "typography" && typoChosen) return `- ${a.label}: la indicada en la sección de tipografías.`;
    if (themes[0]) return `- ${a.label}: ${themes[0].direction[a.key]}.`;
    return `- ${a.label}: propuesta coherente con la descripción de la temática, igual en los doce meses.`;
  });
  section("Temática y diseño general", [
    c.theme.trim() ? `Descripción del usuario: ${quote(c.theme)}` : "El usuario no definió una temática: usar un diseño sobrio, de fondo claro y sin ilustraciones.",
    ...(c.visualStyle !== "Según la temática" ? [`Estilo general: ${c.visualStyle.toLowerCase()}.`] : []),
    ...(themes.length > 1 ? [`Combinar con detalles de: ${themes.slice(1, 3).map((t) => `${t.name.toLowerCase()} (${t.direction.decoration})`).join("; ")}.`] : []),
    ...(c.theme.trim() || ASPECTS.some((a) => c.direction[a.key].trim())
      ? ["Dirección visual (la descripción del usuario prevalece si hay diferencias):", ...direction]
      : []),
    "La decoración se ubica en márgenes, encabezados y fondos. Detrás de los números, el fondo debe ser liso y de alto contraste.",
  ]);

  const colors: string[] = [];
  if (c.colorSource === "manual" && c.palette.length) {
    colors.push("- Paleta obligatoria definida por el usuario:", ...c.palette.map((p) => `    ${p.hex.toUpperCase()}${p.role.trim() ? `: ${p.role.trim()}` : ""}`));
  } else if (c.colorSource === "imagenes" && r.images.length) {
    colors.push(`- Derivar la paleta de las imágenes de referencia.${uniqueColors(r.images) ? ` Colores dominantes detectados: ${uniqueColors(r.images)}.` : ""}`);
  } else if (c.colorSource === "logo" && r.logos.length) {
    colors.push(`- Basar la paleta en el logotipo.${uniqueColors(r.logos) ? ` Colores dominantes detectados: ${uniqueColors(r.logos)}.` : ""}`);
  } else {
    colors.push("- Usar la paleta indicada en la dirección visual de la temática.");
  }
  if (c.tone !== "Según el diseño") colors.push(`- Predominio de ${c.tone.toLowerCase()}.`);
  colors.push(
    c.headerColors === "diferentes"
      ? "- Cada encabezado de mes lleva un color distinto dentro de la misma paleta, con idéntica forma y tamaño."
      : "- Los doce encabezados de mes comparten el mismo color y estilo.",
    c.highlightWeekend ? "- Destacar sábados y domingos con un color diferente al de los días hábiles." : "- Sábados y domingos llevan el mismo color que los demás días.",
  );
  if (r.marks.some((m) => m.kind === "feriado")) {
    colors.push(c.highlightHolidays ? "- Diferenciar los feriados con un fondo o color propio, sin tapar el número." : "- Los feriados no llevan un color especial: solo figuran en la lista de referencias.");
  }
  const TYPE_DESC: Record<string, string> = {
    Clásica: "clásica, con serifa y buena proporción", Moderna: "moderna, sans serif limpia",
    Decorativa: "decorativa en encabezados y títulos, con números en una fuente simple", Corporativa: "corporativa, neutra y consistente",
  };
  colors.push(typoChosen ? `- Tipografía ${TYPE_DESC[c.typography]}.` : "- Tipografía según la dirección visual de la temática.");
  if (c.largeText) colors.push("- Números y nombres de meses grandes, con el mayor tamaño que permita cada bloque.");
  if (c.typeNote.trim()) colors.push(`- Indicaciones sobre el texto: ${c.typeNote.trim()}`);
  colors.push("- Los números usan una sola fuente y un solo tamaño en los doce meses.");
  section("Colores y tipografías", colors);

  if (r.images.length) {
    const USE = {
      referencia: "usar solo como referencia estética (color, atmósfera, estilo); no copiarla dentro del diseño",
      directa: "incorporar la imagen en la composición; se puede recortar o ajustar la luz, conservando el sujeto reconocible",
      exacta: "reproducir con total fidelidad, sin redibujar, recolorear ni deformar",
    };
    section("Imágenes suministradas", [
      ...r.images.flatMap((im, i) => {
        const isLogo = im.role === "Logotipo empresarial";
        return [
          `- Imagen ${i + 1} (${im.name}). Función: ${im.role.toLowerCase()}.`,
          `    Uso: ${USE[im.use]}.`,
          ...(isLogo && im.use !== "referencia" ? ["    Conservar la forma, los colores, el texto y las proporciones del logotipo original."] : []),
          ...(im.place !== AUTO_PLACE ? [`    Ubicación: ${placeText(im)}.`] : []),
          ...(im.note.trim() ? [`    Indicación: ${im.note.trim()}`] : []),
        ];
      }),
      "Ninguna imagen puede superponerse a las cuadrículas ni modificar su tamaño o alineación.",
    ]);
  }

  if (r.logos.length) {
    section("Logotipo e identidad de marca", r.logos.flatMap((l, i) => [
      `- Imagen ${r.images.length + i + 1} (${l.name}): ${l.kind === "logotipo" ? "logotipo" : "imagen de marca"}.`,
      `    Ubicación: ${placeText(l)}. Tamaño relativo: ${l.size.toLowerCase()}. Aparece ${l.times === "una" ? "una sola vez" : "varias veces, siempre idéntico y sin invadir los meses"}.`,
      l.exact
        ? "    Reproducir exactamente el original: mismos colores, proporciones, texto y forma. No redibujar, estilizar, deformar ni añadir efectos."
        : "    Se permite adaptar su acabado al diseño, siempre que siga siendo reconocible y conserve sus proporciones.",
      l.integration === "integrado"
        ? `    Integrarlo en la composición mediante su entorno (fondo, luz, alineación)${l.exact ? ", sin alterar el logotipo" : ""}.`
        : "    Mantenerlo como elemento independiente, con un área libre alrededor.",
      ...(l.note.trim() ? [`    Indicación: ${l.note.trim()}`] : []),
    ]));
  }

  const texts: string[] = [];
  if (c.elements.bigYear) texts.push(`- Año destacado: mostrar «${c.year}» en gran tamaño, como elemento principal de la cabecera.`);
  for (const k of r.texts) texts.push(`- ${TEXT_LABELS[k]}: ${quote(c.texts[k].text)}. Ubicación: ${placeText(c.texts[k])}.`);
  if (texts.length) section("Título, año y textos adicionales", texts);

  section("Frases, mensajes y reflexiones", r.phrases.length
    ? [
        `Incorporar exactamente ${r.phrases.length} ${r.phrases.length === 1 ? "mensaje" : "mensajes"}, con el texto literal:`,
        ...r.phrases.flatMap((p, i) => [
          `- Mensaje ${i + 1}: ${quote(p.text)}`,
          `    Ubicación: ${placeText(p)}. Importancia: ${p.importance.toLowerCase()}. ${p.position === "fija" ? "Posición fija, alineada a la retícula." : "Tratamiento decorativo, integrado a la composición."}`,
          ...(p.style.trim() ? [`    Estilo del texto: ${p.style.trim()}`] : []),
        ]),
      ]
    : ["No incorporar frases, mensajes ni textos reflexivos adicionales."]);

  section("Datos de contacto y presentación", r.contact.length
    ? [
        `Mostrar únicamente estos datos, copiados carácter por carácter. Ubicación: ${placeText(c.contactPlace)}.`,
        ...r.contact.map((f) => `- ${f.label.trim() || "Dato"}: ${f.value.trim()}`),
        "No agregar, completar ni suponer ningún otro dato.",
      ]
    : ["No incorporar datos de contacto ni información personal."]);

  if (r.marks.length) {
    const line = (m: (typeof r.marks)[number]) => `- ${m.day} de ${MONTHS[m.month].toLowerCase()} (${day(weekday(c.year, m.month, m.day))})${m.label ? `: ${m.label}` : ""}`;
    const fer = r.marks.filter((m) => m.kind === "feriado");
    const esp = r.marks.filter((m) => m.kind === "especial");
    section("Fechas señaladas", [
      ...(fer.length ? ["Feriados:", ...fer.map(line)] : []),
      ...(esp.length ? ["Fechas especiales, señaladas con un contorno discreto:", ...esp.map(line)] : []),
      "Señalar solo estas fechas. Sus nombres van en una lista de referencias pequeña y legible, fuera de las cuadrículas.",
    ]);
  }

  const has = (p: string) => c.purposes.includes(p);
  const print = has("Diseño para impresión");
  section("Formato y presentación", [
    `- Formato ${fmt.label}, orientación ${c.orientation}: ${fmt.w} × ${fmt.h} ${fmt.unit} (proporción ancho/alto ${fmt.ratio}).`,
    ...(c.usage !== "Sin soporte definido" ? [`- Presentación: ${c.usage.toLowerCase()}${c.usage.includes("escritorio") ? ", para leer a unos 60 cm" : ", para leer a distancia"}.`] : []),
    ...(has("Alta resolución") || print ? [`- Resolución: ${fmt.pxW} × ${fmt.pxH} px${fmt.unit === "mm" ? " (300 ppp)" : ""}, o la máxima disponible con la misma proporción.`] : []),
    ...(print ? ["- Impresión: 3 mm de sangrado por lado y ningún texto a menos de 10 mm del borde (5 mm en formatos menores que A5)."] : ["- Mantener libre de texto un margen del 4 % en cada lado."]),
    ...(has("Diseño para pantalla") ? ["- Pantalla: colores RGB y contraste suficiente para leer las fechas en un monitor."] : []),
    ...(has("Diseño para publicidad") ? ["- Publicidad: la marca o el producto se reconoce primero, sin reducir el tamaño del calendario por debajo de lo legible."] : []),
    ...(has("Diseño para presentación empresarial") ? ["- Presentación empresarial: acabado sobrio, alineación estricta y jerarquía institucional."] : []),
    "- Vista frontal y plana del almanaque completo, sin perspectiva, maqueta, manos, pared ni sombras externas.",
    `- El bloque de doce meses ocupa al menos el ${c.size === "tarjeta" ? "80" : "55"} % de la superficie.`,
  ]);

  const absent = ELEMENT_INFO.filter((e) => {
    switch (e.key) {
      case "images": return !r.images.length;
      case "phrases": return !r.phrases.length;
      case "logo": return !r.logos.length && !r.images.some((i) => i.role === "Logotipo empresarial" && i.use !== "referencia");
      case "contact": return !r.contact.length;
      case "holidays": return !r.marks.some((m) => m.kind === "feriado");
      case "specialDates": return !r.marks.some((m) => m.kind === "especial");
      case "bigYear":
      case "weekNumbers": return !c.elements[e.key];
      default: return !r.texts.includes(e.key);
    }
  });
  if (absent.length) {
    section("Elementos excluidos", [
      "El usuario no solicitó estos elementos. No deben aparecer en el diseño:",
      ...absent.map((e) => `- ${e.exclude[0].toUpperCase()}${e.exclude.slice(1)}.`),
    ]);
  }

  section("Restricciones obligatorias", [
    "- No alterar la estructura real del calendario.",
    "- No inventar, duplicar, omitir ni desplazar fechas.",
    "- No cambiar el orden de los meses.",
    `- No modificar la distribución semanal de ${day(order[0])} a ${day(order[6])}.`,
    "- No sacrificar legibilidad por decoración.",
    "- No incorporar información personal no proporcionada ni inventar datos de contacto.",
    "- No añadir frases ni textos que no figuren en este prompt.",
    "- No modificar arbitrariamente los logotipos originales.",
    "- No usar elementos decorativos que oculten fechas.",
    "- No permitir que las imágenes temáticas alteren la cuadrícula.",
    "- Mantener el almanaque como una composición única y coherente.",
    "- Usar las referencias visuales como guía de estilo, respetando las instrucciones específicas del usuario.",
  ]);

  if (c.extraInstructions.trim()) section("Instrucciones adicionales del usuario", [c.extraInstructions.trim()]);

  section("Control final antes de entregar", [
    "Revisar el resultado y corregir cualquier diferencia:",
    `- Hay doce meses, de enero a diciembre, en ${cols} columnas por ${rows} filas.`,
    `- Cada mes termina en su día correcto; febrero tiene ${daysInMonth(c.year, 1)} días.`,
    `- El día 1 de cada mes cae en: ${months.map((m) => `${m.name.toLowerCase()}, ${day(m.firstWeekday)}`).join("; ")}.`,
    "- Los nombres de meses y días están bien escritos, con sus acentos.",
    "- Todos los números se leen con claridad y ninguno queda tapado.",
    "- Solo aparecen los textos, imágenes y datos indicados en este prompt.",
  ]);

  return out.join("\n");
}

/** Nombre de archivo del TXT. */
export const promptFilename = (c: Config) => `prompt-${slug(c.name)}-${c.year}.txt`;
