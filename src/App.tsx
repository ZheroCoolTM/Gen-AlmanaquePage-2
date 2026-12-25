import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarSheet } from "./components/CalendarSheet";
import { ContactPanel, ImagesPanel, PhrasesPanel, StructurePanel, ThemePanel, YearPanel, type Patch } from "./components/PanelsContent";
import { ColorsPanel, ElementsPanel, FormatPanel, LogosPanel, PreviewPanel, PromptPanel } from "./components/PanelsDesign";
import { Button, FileButton, Modal } from "./components/ui";
import { buildPrompt, type StepId } from "./lib/prompt";
import { deleteProject, download, downloadUrl, exportConfig, importConfig, listProjects, loadDraft, saveDraft, saveProject, type SavedProject } from "./lib/storage";
import { defaultConfig, SIZES, uid, type Config } from "./lib/types";
import { cn } from "./utils/cn";

const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);
const active = (c: Config) => Object.values(c.elements).filter(Boolean).length;

const STEPS: { id: StepId; name: string; title: string; intro?: string; state: (c: Config) => string }[] = [
  { id: "year", name: "Año", title: "¿Qué año quieres generar?", state: (c) => String(c.year) },
  { id: "structure", name: "Estructura", title: "Estructura calendárica", intro: "Las fechas se calculan solas. Aquí decides cómo se ordenan.", state: (c) => `${c.layout.replace("x", " × ")}, desde ${c.weekStart === "mon" ? "lunes" : "domingo"}` },
  { id: "theme", name: "Temática", title: "Temática y diseño", state: (c) => (c.theme.trim() ? "Descrita" : "Por describir") },
  { id: "images", name: "Imágenes", title: "Imágenes de referencia", state: (c) => (!c.images.length ? "Sin imágenes" : c.elements.images ? count(c.images.length, "imagen", "imágenes") : "Sin usar") },
  { id: "phrases", name: "Frases", title: "Frases, mensajes y reflexiones", state: (c) => (c.elements.phrases ? count(c.phrases.length, "mensaje", "mensajes") : "Desactivado") },
  { id: "contact", name: "Contacto", title: "Datos de contacto y presentación", state: (c) => (c.elements.contact ? count(c.contact.filter((f) => f.on).length, "dato", "datos") : "Desactivado") },
  { id: "logos", name: "Logotipos", title: "Logotipos y marcas", state: (c) => (c.elements.logo ? count(c.logos.length, "archivo", "archivos") : "Desactivado") },
  { id: "colors", name: "Colores y letras", title: "Colores y tipografías", state: (c) => ({ tema: "Según la temática", manual: "Paleta propia", imagenes: "De las imágenes", logo: "Del logotipo" })[c.colorSource] },
  { id: "format", name: "Formato", title: "Formato y presentación", state: (c) => `${SIZES[c.size].label}, ${c.orientation}` },
  { id: "elements", name: "Elementos", title: "Elementos del almanaque", intro: "Lo que quede sin marcar se excluye expresamente del diseño.", state: (c) => count(active(c), "activo", "activos") },
  { id: "preview", name: "Vista previa", title: "Vista previa del calendario", state: () => "Doce meses" },
  { id: "prompt", name: "Prompt", title: "Prompt maestro", state: () => "Resultado final" },
];

type Dialog = "projects" | "clear" | "reset" | null;

// La descarga es el archivo compilado, nunca el DOM con los datos del usuario.
const portable = import.meta.env.MODE === "portatil" ? null : import.meta.glob<string>("../abrir-almanaque.html", {
  eager: true, query: "?raw", import: "default",
})["../abrir-almanaque.html"];
const hostedStandalone = import.meta.env.MODE === "portatil" && /^https?:$/.test(location.protocol);
const portableName = "Almanaque-portatil.html";

export default function App() {
  const [config, setConfig] = useState<Config>(defaultConfig);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<StepId>("year");
  const [generated, setGenerated] = useState<{ text: string; from: Config } | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const draftFailed = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const rail = useRef<HTMLElement>(null);

  const notify = useCallback((text: string) => setToast({ text, id: Date.now() }), []);
  const patch: Patch = useCallback((p) => setConfig((c) => ({ ...c, ...(typeof p === "function" ? p(c) : p) })), []);

  useEffect(() => {
    let ignore = false;
    loadDraft().then((d) => {
      if (ignore) return;
      if (d) { setConfig(d.config); setProjectId(d.projectId); }
      setReady(true);
    }).catch(() => {
      // No sobrescribir un borrador que no se pudo leer al abrir el archivo.
      if (!ignore) notify("No se pudo leer el borrador. Para guardar una copia usa Proyectos > Exportar.");
    });
    return () => { ignore = true; };
  }, [notify]);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      saveDraft({ projectId, config }).catch(() => {
        if (!draftFailed.current) notify("Este navegador no permite guardar aquí. Usa Exportar para conservar tu trabajo.");
        draftFailed.current = true;
      });
    }, 500);
    return () => clearTimeout(t);
  }, [config, projectId, ready, notify]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const go = useCallback((s: StepId) => {
    setStep(s);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      heading.current?.focus({ preventScroll: true });
      const r = rail.current;
      const el = r?.querySelector<HTMLElement>("[aria-current]");
      if (r && el) r.scrollTo({ left: el.offsetLeft - 40 });
    });
  }, []);

  const generate = () => {
    setGenerated({ text: buildPrompt(config), from: config });
    go("prompt");
  };
  const otherYear = () => {
    go("year");
    setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>('[data-year="main"]');
      input?.focus();
      input?.select();
    }, 60);
  };

  const save = async (asNew = false) => {
    const id = asNew || !projectId ? uid() : projectId;
    try {
      await saveProject({ id, savedAt: Date.now(), config });
      setProjectId(id);
      setProjects(await listProjects());
      notify(`«${config.name.trim() || "Sin nombre"}» guardado en este navegador.`);
    } catch {
      notify("No se pudo guardar. Usa Exportar para conservar una copia.");
    }
  };
  const openProjects = async () => {
    try {
      setProjects(await listProjects());
    } catch {
      notify("Este navegador no permite leer proyectos guardados.");
    }
    setDialog("projects");
  };
  const load = (c: Config, id: string | null) => {
    setConfig(c);
    setProjectId(id);
    setGenerated(null);
    setDialog(null);
    go("year");
  };
  const importFile = async ([file]: File[]) => {
    try {
      const c = await importConfig(file);
      load(c, null);
      notify(`«${c.name}» importado.`);
    } catch {
      notify("El archivo no es una configuración exportada desde este generador.");
    }
  };
  const clear = () => {
    setConfig((c) => ({ ...defaultConfig(), name: c.name, year: c.year, minYear: c.minYear, maxYear: c.maxYear, weekStart: c.weekStart, layout: c.layout }));
    setGenerated(null);
    setDialog(null);
    notify("Configuración limpia. El año y la estructura se conservaron.");
  };
  const reset = () => {
    load(defaultConfig(), null);
    notify("Proyecto nuevo.");
  };

  const index = STEPS.findIndex((s) => s.id === step);
  const current = STEPS[index];
  const full = step === "preview" || step === "prompt";
  const props = { c: config, patch, go, notify };

  return (
    <div className="mx-auto max-w-[1560px] px-3 pb-20 sm:px-5">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
        <h1 className="wide max-w-64 text-[17px] font-extrabold leading-tight text-ink">Generador inteligente de almanaques personalizados</h1>
        <input aria-label="Nombre del proyecto" value={config.name} onChange={(e) => patch({ name: e.target.value })} className="control min-w-0 flex-1 basis-48 font-semibold sm:max-w-72" />
        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          <Button onClick={() => {
            const w = window.open("#agenda", "mi-almanaque", "popup,width=900,height=760");
            if (w) w.focus();
            else location.hash = "agenda";
          }}>Mi almanaque</Button>
          <Button onClick={() => save()}>Guardar</Button>
          <Button onClick={openProjects}>Proyectos</Button>
          <Button variant="quiet" className="px-2" onClick={() => setDialog("clear")}>Limpiar</Button>
          <Button variant="quiet" className="px-2" onClick={() => setDialog("reset")}>Reiniciar</Button>
          <Button variant="primary" onClick={generate}>Generar prompt maestro</Button>
        </div>
      </header>

      <div className={cn("grid items-start gap-4 lg:grid-cols-[210px_minmax(0,1fr)]", !full && "xl:grid-cols-[210px_minmax(0,1fr)_minmax(400px,34%)]")}>
        <nav ref={rail} aria-label="Apartados" className="relative -mx-3 min-w-0 overflow-x-auto px-3 lg:sticky lg:top-4 lg:mx-0 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:px-0">
          <ol className="flex gap-1 lg:block">
            {STEPS.map((s, i) => {
              const on = s.id === step;
              return (
                <li key={s.id} className="shrink-0">
                  <button type="button" aria-current={on ? "step" : undefined} onClick={() => go(s.id)}
                    className={cn("flex w-full items-center gap-2.5 rounded-[3px] py-1 pl-1 pr-3 text-left transition-colors focus-visible:-outline-offset-3", on ? "bg-white" : "hover:bg-white/60")}>
                    <span className={cn("narrow grid size-9 shrink-0 place-items-center rounded-[2px] text-xl font-bold tabular-nums", on ? "bg-red text-white" : "text-ink")}>{i + 1}</span>
                    <span className="min-w-0">
                      <span className="block whitespace-nowrap text-sm font-semibold leading-tight">{s.name}</span>
                      <span className="hidden truncate text-[13px] leading-tight text-soft lg:block">{s.state(config)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {location.protocol !== "file:" && (portable || hostedStandalone) && (
            <div className="sticky left-0 mt-2 lg:mt-4 lg:border-t lg:border-field/40 lg:pt-4">
              <Button className="w-full gap-2" onClick={() => {
                if (portable) download(new Blob([portable], { type: "text/html;charset=utf-8" }), portableName);
                else downloadUrl(location.href, portableName);
                notify(`Abre ${portableName} con doble clic. La descarga no incluye tus proyectos ni tus notas.`);
              }}>
                <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
                </svg>
                Descargar aplicación
              </Button>
              <p className="mt-2 hidden text-center text-[13px] text-soft lg:block">HTML para usar sin conexión</p>
            </div>
          )}
        </nav>

        <main className="min-w-0 rounded-[4px] bg-white p-4 sm:p-7">
          <h2 ref={heading} tabIndex={-1} className="wide text-2xl font-extrabold leading-tight text-ink outline-none sm:text-[28px]">{current.title}</h2>
          {current.intro && <p className="mt-1.5 max-w-prose text-soft">{current.intro}</p>}
          <div className="mt-6">
            {step === "year" && <YearPanel {...props} />}
            {step === "structure" && <StructurePanel {...props} />}
            {step === "theme" && <ThemePanel {...props} />}
            {step === "images" && <ImagesPanel {...props} />}
            {step === "phrases" && <PhrasesPanel {...props} />}
            {step === "contact" && <ContactPanel {...props} />}
            {step === "logos" && <LogosPanel {...props} />}
            {step === "colors" && <ColorsPanel {...props} />}
            {step === "format" && <FormatPanel {...props} />}
            {step === "elements" && <ElementsPanel {...props} />}
            {step === "preview" && <PreviewPanel {...props} onOtherYear={otherYear} onGenerate={generate} />}
            {step === "prompt" && <PromptPanel {...props} prompt={generated?.text ?? ""} stale={!!generated && generated.from !== config} onGenerate={generate} onOtherYear={otherYear} />}
          </div>
          {!full && (
            <div className="mt-8 flex justify-between gap-3 border-t border-rule pt-4">
              {index > 0 ? <Button onClick={() => go(STEPS[index - 1].id)}>Anterior</Button> : <span />}
              <Button onClick={() => go(STEPS[index + 1].id)}>Siguiente: {STEPS[index + 1].name.toLowerCase()}</Button>
            </div>
          )}
        </main>

        {!full && (
          <aside aria-label="Calendario en vivo" className="sticky top-4 hidden max-h-[calc(100vh-2rem)] overflow-y-auto xl:block">
            <div className="border-t-[6px] border-ink bg-white"><CalendarSheet config={config} /></div>
            <Button className="mt-2 w-full" onClick={() => go("preview")}>Ampliar calendario</Button>
          </aside>
        )}
      </div>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-4 z-10 flex justify-center">
        {toast && <p className="max-w-lg rounded-[3px] bg-ink-deep px-4 py-3 font-medium text-white">{toast.text}</p>}
      </div>

      <Modal open={dialog === "projects"} title="Proyectos guardados" onClose={() => setDialog(null)}>
        {projects.length ? (
          <ul className="max-h-[45vh] overflow-y-auto border-t border-rule">
            {projects.map((p) => (
              <li key={p.id} className="flex items-center gap-2 border-b border-rule py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.config.name || "Sin nombre"}{p.id === projectId && <span className="font-normal text-soft"> (abierto)</span>}</p>
                  <p className="text-sm text-soft">Año {p.config.year}, guardado el {new Date(p.savedAt).toLocaleString("es", { dateStyle: "medium", timeStyle: "short" })}</p>
                </div>
                <Button onClick={() => load(p.config, p.id)}>Abrir</Button>
                <Button variant="quiet" className="px-1" onClick={async () => {
                  try {
                    await deleteProject(p.id);
                    setProjects((x) => x.filter((y) => y.id !== p.id));
                    if (p.id === projectId) setProjectId(null);
                  } catch {
                    notify("No se pudo eliminar el proyecto.");
                  }
                }}>Eliminar</Button>
              </li>
            ))}
          </ul>
        ) : <p>Todavía no hay proyectos. Guarda el actual para volver a usarlo con otro año u otro diseño.</p>}
        <p className="mt-4 text-sm text-soft">Abrir o importar reemplaza la configuración en pantalla.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => save(true)}>Guardar como nuevo</Button>
          <Button onClick={() => { exportConfig(config); notify("Configuración exportada."); }}>Exportar</Button>
          <FileButton accept=".json,application/json" onFiles={importFile}>Importar</FileButton>
        </div>
      </Modal>

      <Modal open={dialog === "clear"} title="¿Limpiar la configuración?" onClose={() => setDialog(null)}>
        <p>Se borran el diseño, las imágenes, los textos y los datos de contacto. Se conservan el nombre, el año y la estructura.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={() => setDialog(null)}>Cancelar</Button>
          <Button variant="danger" onClick={clear}>Limpiar configuración</Button>
        </div>
      </Modal>
      <Modal open={dialog === "reset"} title="¿Reiniciar el proyecto?" onClose={() => setDialog(null)}>
        <p>Se empieza de cero con los valores iniciales. Los proyectos guardados no se borran.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={() => setDialog(null)}>Cancelar</Button>
          <Button variant="danger" onClick={reset}>Reiniciar proyecto</Button>
        </div>
      </Modal>
    </div>
  );
}
