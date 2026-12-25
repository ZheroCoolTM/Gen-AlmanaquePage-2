import { buildYear, WEEKDAYS, weekdayOrder } from "./calendar";
import { activeMarks } from "./holidays";
import type { Config } from "./types";

const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("La imagen no se puede leer"));
    img.src = src;
  });
}

/** Colores dominantes: agrupa píxeles y descarta tonos demasiado parecidos. */
function extractPalette(img: HTMLImageElement): string[] {
  const size = 72;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const key = ((data[i] >> 5) << 6) | ((data[i + 1] >> 5) << 3) | (data[i + 2] >> 5);
    const b = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    b.n++; b.r += data[i]; b.g += data[i + 1]; b.b += data[i + 2];
    buckets.set(key, b);
  }
  const picked: number[][] = [];
  for (const b of [...buckets.values()].sort((x, y) => y.n - x.n)) {
    const c = [b.r / b.n, b.g / b.n, b.b / b.n];
    if (picked.every((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 58)) picked.push(c);
    if (picked.length === 5) break;
  }
  return picked.map(([r, g, b]) => hex(r, g, b));
}

export async function readImage(file: File): Promise<{ name: string; dataUrl: string; palette: string[] }> {
  if (!file.type.startsWith("image/")) throw new Error("El archivo no es una imagen");
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
  const img = await loadImage(dataUrl);
  let palette: string[] = [];
  try {
    palette = extractPalette(img);
  } catch {
    // Algunos SVG no permiten leer píxeles; la imagen sigue siendo utilizable.
  }
  return { name: file.name, dataUrl, palette };
}

/** Dibuja la estructura exacta como PNG para adjuntarla a la IA. */
export async function renderTemplate(c: Config): Promise<Blob> {
  await document.fonts.ready;
  const [cols, rows] = c.layout.split("x").map(Number);
  const wk = c.elements.weekNumbers ? 1 : 0;
  const cell = 64;
  const mw = cell * (7 + wk);
  const mh = 90 + 50 + 6 * 54;
  const gap = 70;
  const pad = 90;
  const top = 230;
  const canvas = document.createElement("canvas");
  canvas.width = pad * 2 + cols * mw + (cols - 1) * gap;
  canvas.height = top + rows * mh + (rows - 1) * gap + pad;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  const INK = "#1c2a6b";
  const RED = "#cf1f2b";
  const font = (w: number, px: number) => `${w} ${px}px "Archivo Variable", Arial, sans-serif`;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = INK;
  ctx.font = font(800, 150);
  ctx.fillText(String(c.year), canvas.width / 2, 130);

  const order = weekdayOrder(c.weekStart);
  const marks = new Map(activeMarks(c).map((m) => [`${m.month}-${m.day}`, m.kind]));
  buildYear(c.year, c.weekStart).forEach((m, i) => {
    const x0 = pad + (i % cols) * (mw + gap);
    const y0 = top + Math.floor(i / cols) * (mh + gap);
    ctx.fillStyle = INK;
    ctx.fillRect(x0, y0, mw, 66);
    ctx.fillStyle = "#fff";
    ctx.font = font(700, 40);
    ctx.fillText(m.name.toUpperCase(), x0 + mw / 2, y0 + 35);
    const red = (wd: number) => c.highlightWeekend && (wd === 0 || wd === 6);
    order.forEach((wd, k) => {
      ctx.fillStyle = red(wd) ? RED : INK;
      ctx.font = font(700, 25);
      ctx.fillText(WEEKDAYS[wd].slice(0, 2).toUpperCase(), x0 + (k + wk + 0.5) * cell, y0 + 100);
    });
    m.weeks.forEach((w, r) => {
      const y = y0 + 152 + r * 54;
      if (wk) {
        ctx.fillStyle = "#7780a8";
        ctx.font = font(500, 22);
        ctx.fillText(String(w.number), x0 + cell / 2, y);
      }
      w.days.forEach((d, k) => {
        if (!d) return;
        const x = x0 + (k + wk + 0.5) * cell;
        const mark = marks.get(`${m.index}-${d}`);
        const holiday = mark === "feriado" && c.highlightHolidays;
        if (holiday) {
          ctx.fillStyle = RED;
          ctx.fillRect(x - 27, y - 25, 54, 47);
        } else if (mark === "especial") {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3;
          ctx.strokeRect(x - 27, y - 25, 54, 47);
        }
        ctx.fillStyle = holiday ? "#fff" : red(order[k]) ? RED : "#1a1f3a";
        ctx.font = font(600, 34);
        ctx.fillText(String(d), x, y);
      });
    });
  });
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("png"))), "image/png"),
  );
}
