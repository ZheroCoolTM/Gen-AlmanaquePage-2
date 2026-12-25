import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "../utils/cn";
import { CUSTOM_PLACE, type Place } from "../lib/types";

export function Button({ variant = "plain", className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "plain" | "quiet" | "danger" }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-[3px] px-3.5 py-1.5 text-sm font-semibold transition-colors disabled:opacity-45",
        variant === "primary" && "bg-ink text-white hover:bg-ink-deep",
        variant === "plain" && "border border-field bg-white text-ink hover:border-ink hover:bg-wash",
        variant === "quiet" && "text-ink underline decoration-rule underline-offset-4 hover:decoration-ink",
        variant === "danger" && "bg-red text-white hover:bg-[#a81520]",
        className,
      )}
    />
  );
}

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; className?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      {children(id)}
      {error ? <p role="alert" className="mt-1 text-sm font-medium text-red">{error}</p> : hint && <p className="mt-1 text-sm text-soft">{hint}</p>}
    </div>
  );
}

export function Text({ label, value, onChange, hint, placeholder, rows, className, type = "text" }: {
  label: string; value: string; onChange: (v: string) => void; hint?: string; placeholder?: string; rows?: number; className?: string; type?: string;
}) {
  return (
    <Field label={label} hint={hint} className={className}>
      {(id) =>
        rows ? (
          <textarea id={id} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="control resize-y" />
        ) : (
          <input id={id} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="control" />
        )
      }
    </Field>
  );
}

export function Select({ label, value, options, onChange, className }: {
  label: string; value: string; options: (string | [string, string])[]; onChange: (v: string) => void; className?: string;
}) {
  return (
    <Field label={label} className={className}>
      {(id) => (
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="control">
          {options.map((o) => {
            const [v, l] = typeof o === "string" ? [o, o] : o;
            return <option key={v} value={v}>{l}</option>;
          })}
        </select>
      )}
    </Field>
  );
}

/** Selección única con opciones a la vista. */
export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, l]) => (
          <label key={v} className={cn(
            "flex min-h-10 items-center rounded-[3px] border px-3 py-1.5 text-sm transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-red",
            v === value ? "border-ink bg-ink font-semibold text-white" : "border-field bg-white hover:border-ink hover:bg-wash",
          )}>
            <input type="radio" name={name} checked={v === value} onChange={() => onChange(v)} className="sr-only" />
            {l}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Check({ label, checked, onChange, hint, className }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: string; className?: string }) {
  return (
    <label className={cn("flex items-start gap-2.5 py-1.5", className)}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-[18px] shrink-0 accent-ink" />
      <span className="min-w-0">
        <span className="block">{label}</span>
        {hint && <span className="block text-sm text-soft">{hint}</span>}
      </span>
    </label>
  );
}

/** Interruptor principal de un apartado opcional. */
export function Activate({ label, on, onChange, off }: { label: string; on: boolean; onChange: (v: boolean) => void; off: string }) {
  return (
    <div className={cn("rounded-[3px] border px-4 py-2.5", on ? "border-ink bg-white" : "border-rule bg-wash")}>
      <Check label={<span className="font-semibold">{label}</span>} checked={on} onChange={onChange} hint={on ? undefined : off} />
    </div>
  );
}

export function PlacePicker({ label = "Ubicación", value, options, onChange }: { label?: string; value: Place; options: string[]; onChange: (p: Place) => void }) {
  return (
    <div className="grid min-w-0 gap-3">
      <Select label={label} value={value.place} options={options} onChange={(place) => onChange({ place, custom: value.custom })} />
      {value.place === CUSTOM_PLACE && (
        <Text label="Describe la ubicación" value={value.custom} onChange={(custom) => onChange({ place: value.place, custom })} placeholder="Por encima de los meses, alineado a la izquierda" />
      )}
    </div>
  );
}

export function FileButton({ children, multiple, onFiles, accept = "image/*", variant = "plain" }: {
  children: ReactNode; multiple?: boolean; onFiles: (f: File[]) => void; accept?: string; variant?: "plain" | "primary";
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button variant={variant} onClick={() => ref.current?.click()}>{children}</Button>
      <input ref={ref} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => {
        const files = [...(e.target.files ?? [])];
        e.target.value = "";
        if (files.length) onFiles(files);
      }} />
    </>
  );
}

export function Swatches({ colors }: { colors: string[] }) {
  if (!colors.length) return null;
  return (
    <ul className="flex flex-wrap gap-1" aria-label="Colores detectados">
      {colors.map((c) => <li key={c} title={c} className="size-5 rounded-[2px] border border-black/20" style={{ background: c }}><span className="sr-only">{c}</span></li>)}
    </ul>
  );
}

export function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(560px,calc(100vw-2rem))] rounded-[4px] bg-white p-0 text-text">
      {open && (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id={id} className="text-xl font-bold text-ink">{title}</h2>
            <Button variant="quiet" className="-mt-1 px-1" onClick={onClose}>Cerrar</Button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
