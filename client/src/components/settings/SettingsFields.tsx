import { useState, type ReactNode } from "react";
import { ChevronIcon } from "@/components/icons";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="field"><span className="field-label">{label}</span>{children}</div>;
}

export function Section({ title, defaultOpen = true, children }: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={`settings-section${open ? " open" : ""}`}>
      <button type="button" className="section-head" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <span className="section-title">{title}</span>
        <ChevronIcon className="section-chevron" />
      </button>
      {open && <div className="section-body">{children}</div>}
    </section>
  );
}

export function Segment({ options, value, onChange }: { options: [string, string][]; value: string; onChange: (value: string) => void }) {
  return <div className="seg">{options.map(([key, label]) => <button key={key} className={value === key ? "active" : ""} onClick={() => onChange(key)}>{label}</button>)}</div>;
}
