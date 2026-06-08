import type { ReactNode } from "react";
import { ChevronIcon } from "@/components/icons";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="field"><span className="field-label">{label}</span>{children}</div>;
}

export function Section({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section className={`settings-section${open ? " open" : ""}`}>
      <button type="button" className="panel-section-head" onClick={onToggle} aria-expanded={open}>
        <span className="panel-section-title">{title}</span>
        <ChevronIcon className="panel-section-chevron" />
      </button>
      {open && <div className="panel-section-body">{children}</div>}
    </section>
  );
}

export function Segment({ options, value, onChange }: { options: [string, string][]; value: string; onChange: (value: string) => void }) {
  return <div className="seg">{options.map(([key, label]) => <button key={key} className={value === key ? "active" : ""} onClick={() => onChange(key)}>{label}</button>)}</div>;
}
