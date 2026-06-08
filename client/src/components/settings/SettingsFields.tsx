import type { ReactNode } from "react";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="field"><span className="field-label">{label}</span>{children}</div>;
}

export function Segment({ options, value, onChange }: { options: [string, string][]; value: string; onChange: (value: string) => void }) {
  return <div className="seg">{options.map(([key, label]) => <button key={key} className={value === key ? "active" : ""} onClick={() => onChange(key)}>{label}</button>)}</div>;
}
