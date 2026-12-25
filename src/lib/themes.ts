import type { AspectKey } from "./types";

export const ASPECTS: { key: AspectKey; label: string }[] = [
  { key: "palette", label: "Paleta de colores" },
  { key: "typography", label: "Tipografía" },
  { key: "textures", label: "Texturas" },
  { key: "decoration", label: "Elementos decorativos" },
  { key: "ambience", label: "Ambientación" },
  { key: "headers", label: "Encabezados de los meses" },
  { key: "grid", label: "Cuadrículas" },
  { key: "composition", label: "Composición general" },
  { key: "extras", label: "Elementos adicionales" },
];

export interface Theme {
  name: string;
  example: string;
  match: RegExp;
  direction: Record<AspectKey, string>;
}

type Row = [string, string, RegExp, string, string, string, string, string, string, string, string, string];

/* nombre, ejemplo, detección (texto sin acentos), y los nueve aspectos en el orden de ASPECTS */
const rows: Row[] = [
  ["Automóviles", "Almanaque de automóviles y mecánica, con un auto clásico como protagonista y detalles de taller.",
    /\b(auto(s|movil\w*)?|coches?|mecanic\w*|taller(es)?|motos?|motocicl\w*|camion\w*|vehicul\w*|motor(es)?)\b/,
    "gris grafito #2B2F33, acero #9AA3AB, rojo motor #C8202B y blanco #F7F8F8",
    "sans serif ancha y robusta, inspirada en emblemas y placas de vehículos",
    "metal cepillado, chapa pintada y goma, solo en márgenes y encabezados",
    "herramientas, engranajes, neumáticos y líneas de carrocería",
    "taller ordenado con luz lateral y reflejos controlados sobre la pintura",
    "placas metálicas rectangulares con el nombre del mes en relieve",
    "módulos blancos lisos con números oscuros, como una ficha técnica",
    "vehículo protagonista en la franja superior y bloque de doce meses debajo",
    "datos y marcas presentados como placas de fabricante"],
  ["Artístico", "Almanaque artístico con pinturas, pinceles y colores intensos.",
    /\b(artistic\w*|arte|pintur\w*|pincel\w*|acuarel\w*|oleo|artista\w*)\b/,
    "azul ultramar #2440A8, amarillo cadmio #F6B81A, bermellón #E2412B, verde esmeralda #12805C y blanco lienzo #FBFBF8",
    "sans serif limpia para los números y rotulación de pincel solo en los nombres de los meses",
    "lienzo, empaste de óleo y salpicaduras fuera de las cuadrículas",
    "pinceles, espátulas, tubos de pintura y trazos amplios",
    "estudio de pintor con luz natural y color saturado",
    "una pincelada horizontal distinta para cada mes, con el nombre en contraste",
    "fondo blanco liso y sin textura detrás de los números",
    "marco pictórico que rodea el bloque de meses sin invadirlo",
    "textos apoyados en zonas de color plano para conservar el contraste"],
  ["Tecnológico", "Almanaque tecnológico con estética futurista, oscuro, con circuitos y luz fría.",
    /\b(tecnolog\w*|futurist\w*|software|informatic\w*|digital\w*|circuit\w*|robot\w*|cyber\w*|comput\w*|programa\w*)\b/,
    "azul noche #0B1626, cian #28C7DE, blanco frío #EAF3F8 y gris azulado #6D8296",
    "sans serif geométrica con números tabulares",
    "vidrio esmerilado y trazas de circuito muy tenues en el fondo",
    "nodos, trazas de circuito y retículas de puntos en los márgenes",
    "centro de control en penumbra con luz fría dirigida",
    "barras de interfaz con línea luminosa fina bajo el nombre del mes",
    "paneles opacos oscuros con números claros de alto contraste",
    "retícula modular exacta, con los meses como paneles de un mismo sistema",
    "datos y mensajes en módulos alineados a la misma retícula"],
  ["Floral", "Almanaque floral con flores, naturaleza y tonos suaves.",
    /\b(flor(es|al|ales)?|botanic\w*|naturaleza|jardin\w*|plantas?|primavera\w*)\b/,
    "verde salvia #7F9A80, rosa peonía #E3A3AE, lila #B6A3CC, verde hoja #3F6248 y blanco #FDFEFC",
    "serif ligera para los meses y sans serif clara para los números",
    "papel de acuarela y nervaduras de hoja, muy suaves",
    "ramos, hojas y pétalos agrupados en esquinas y márgenes",
    "jardín por la mañana con luz difusa",
    "nombre del mes acompañado por una flor de la estación, sin repetir especie",
    "fondo blanco con líneas finas en verde salvia",
    "guirnalda perimetral abierta que enmarca los doce meses",
    "textos en espacios limpios entre los ramos"],
  ["Deportivo", "Almanaque deportivo con energía, movimiento y colores de equipo.",
    /\b(deport\w*|futbol\w*|basquet\w*|gimnasi\w*|atlet\w*|running|tenis|rugby|club(es)?)\b/,
    "azul marino #13294B, naranja #F26A1B, blanco #FFFFFF y verde césped #2F8A46",
    "sans serif condensada y pesada, como los números de camiseta",
    "césped, tela técnica y tiza de cancha en los márgenes",
    "líneas de cancha, balones y siluetas en acción",
    "estadio iluminado antes del partido",
    "franjas inclinadas tipo marcador con el nombre del mes",
    "módulos rectos de fondo claro, como una tabla de posiciones",
    "acción deportiva en la parte superior y meses alineados debajo",
    "mensajes y datos tratados como carteles de cancha"],
  ["Infantil", "Almanaque infantil con animales ilustrados, colores alegres y formas simples.",
    /\b(infantil\w*|nin[oa]s?|bebes?|escolar\w*|jardin de infantes|juguet\w*|dibujos animados)\b/,
    "celeste #6CC5E9, amarillo #FFD23F, coral #FF7A66, verde manzana #7CC957 y blanco #FFFFFF",
    "sans serif redondeada, con números muy claros",
    "papel recortado y crayón en las ilustraciones",
    "animales, nubes, globos y objetos escolares ilustrados",
    "mundo de cuento soleado y amable",
    "cartel de color distinto por mes con un personaje pequeño al costado",
    "celdas amplias sobre fondo blanco, sin dibujos detrás de los números",
    "personajes alrededor del bloque de meses, que señalan sin tapar",
    "textos dentro de carteles o globos con buen margen interno"],
  ["Religioso", "Almanaque religioso, sereno y luminoso, con vitrales y luz cálida.",
    /\b(religios\w*|iglesia\w*|cristian\w*|catolic\w*|virgen|santos?|biblic\w*|parroqui\w*|evangelic\w*)\b/,
    "azul manto #2C4C86, dorado #C39A3B, blanco #FEFEFC y borgoña #7A2336",
    "serif clásica de proporción humanista",
    "vitral, piedra clara y pan de oro en detalles mínimos",
    "arcos, vitrales, ramas de olivo y luz entrando por ventanales",
    "templo en calma con luz de la mañana",
    "nombre del mes bajo un arco fino dorado",
    "fondo blanco con filetes dorados muy delgados",
    "escena principal arriba, simétrica, con los meses ordenados debajo",
    "mensajes centrados, con espacio alrededor"],
  ["Fotografía", "Almanaque de fotografía con una gran imagen de paisaje y diseño editorial sobrio.",
    /\b(fotogra\w*|fotos?|camaras?|paisaj\w*)\b/,
    "negro #161616, blanco #FFFFFF, gris medio #8A8D90 y un acento tomado de la fotografía principal",
    "sans serif neutra en dos pesos",
    "papel fotográfico mate, sin texturas añadidas",
    "ninguno más allá de la fotografía y filetes finos",
    "luz natural y revelado fiel, sin filtros marcados",
    "nombre del mes alineado a la izquierda, sin caja",
    "números sobre blanco, sin líneas verticales",
    "fotografía a sangre en el tercio superior y meses en el área blanca inferior",
    "créditos y datos en cuerpo pequeño legible, alineados a la retícula"],
  ["Minimalista", "Almanaque minimalista, con mucho aire, dos colores y tipografía protagonista.",
    /\b(minimal\w*|sencill\w*|sobri\w*|simple)\b/,
    "blanco #FFFFFF, negro suave #1D1D1F y un único acento azul #2456D6",
    "sans serif neogrotesca en dos pesos",
    "ninguna, superficie lisa",
    "ninguno, solo alineación y espacio",
    "espacio neutro y silencioso",
    "nombre del mes en negrita pequeña, alineado a la izquierda",
    "números sin líneas ni recuadros, con separación generosa",
    "márgenes amplios y retícula estricta",
    "textos cortos alineados al mismo eje que los meses"],
  ["Empresarial", "Almanaque empresarial moderno, elegante y profesional.",
    /\b(empresa\w*|corporativ\w*|profesional\w*|oficina\w*|negocios?|institucional\w*)\b/,
    "azul corporativo #17386B, gris pizarra #56616E, blanco #FFFFFF y acento turquesa #1996A0",
    "sans serif corporativa con jerarquía clara",
    "papel liso con planos de color sólidos",
    "planos geométricos y líneas arquitectónicas en los márgenes",
    "edificio contemporáneo con luz natural",
    "barra sólida de color corporativo con el nombre en blanco",
    "fondo blanco con filetes grises finos",
    "banda de identidad superior, meses al centro y banda de datos inferior",
    "marca y datos con la jerarquía de una papelería institucional"],
  ["Publicitario", "Almanaque publicitario comercial, con el producto destacado y espacio para la marca.",
    /\b(publicita\w*|comercial\w*|comercios?|tiendas?|productos?|promocion\w*|ventas?|negocio)\b/,
    "rojo #D9232E, amarillo #FFC91F, blanco #FFFFFF y azul oscuro #1B2C57",
    "sans serif pesada para la marca y neutra para los números",
    "impresión offset lisa, colores planos",
    "producto destacado, bandas de color y marcos simples",
    "exhibición de producto con iluminación pareja",
    "cinta de color sólido con el nombre del mes en blanco",
    "fondo blanco con números grandes y oscuros",
    "producto y marca en el tercio superior, meses debajo y sector comercial al pie",
    "sector publicitario separado del calendario por una banda de color"],
];

export const THEMES: Theme[] = rows.map(([name, example, match, ...aspects]) => ({
  name,
  example,
  match,
  direction: Object.fromEntries(ASPECTS.map((a, i) => [a.key, aspects[i]])) as Record<AspectKey, string>,
}));

/** Describen el contexto o el medio; ceden ante una temática concreta. */
const GENERIC = ["Empresarial", "Publicitario", "Minimalista", "Fotografía"];
const isGeneric = (t: Theme) => Number(GENERIC.includes(t.name));

/** Temáticas reconocidas: primero las concretas, luego por orden de aparición. */
export function detectThemes(description: string): Theme[] {
  const s = description.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return THEMES.map((t) => ({ t, at: s.search(t.match) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => isGeneric(a.t) - isGeneric(b.t) || a.at - b.at)
    .map((x) => x.t);
}
