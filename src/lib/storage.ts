import { normalizeConfig, type Config } from "./types";

/** IndexedDB en lugar de localStorage: las imágenes superan con facilidad su límite de 5 MB. */
export interface SavedProject {
  id: string;
  savedAt: number;
  config: Config;
}

export interface Draft {
  projectId: string | null;
  config: Config;
}

const DB_NAME = "generador-almanaques";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("projects", { keyPath: "id" });
      req.result.createObjectStore("draft");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      tx.oncomplete = () => resolve(req.result as T);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function listProjects(): Promise<SavedProject[]> {
  const all = await run<SavedProject[]>("projects", "readonly", (s) => s.getAll());
  return all.map((p) => ({ ...p, config: normalizeConfig(p.config) })).sort((a, b) => b.savedAt - a.savedAt);
}
export const saveProject = (p: SavedProject) => run<void>("projects", "readwrite", (s) => s.put(p));
export const deleteProject = (id: string) => run<void>("projects", "readwrite", (s) => s.delete(id));

export const saveDraft = (d: Draft) => run<void>("draft", "readwrite", (s) => s.put(d, "current"));
export async function loadDraft(): Promise<Draft | null> {
  const d = await run<Draft | undefined>("draft", "readonly", (s) => s.get("current"));
  return d ? { projectId: d.projectId ?? null, config: normalizeConfig(d.config) } : null;
}

export const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "almanaque";

export function downloadUrl(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  downloadUrl(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function exportConfig(config: Config) {
  const data = JSON.stringify({ app: DB_NAME, version: 1, config }, null, 2);
  download(new Blob([data], { type: "application/json" }), `${slug(config.name)}-${config.year}.json`);
}

export async function importConfig(file: File): Promise<Config> {
  const data = JSON.parse(await file.text());
  if (data?.app !== DB_NAME || !data.config) throw new Error("formato");
  return normalizeConfig(data.config);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}
