import type { ReactNode } from "react";

export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return <div className="empty"><strong>{title}</strong><p>{text}</p>{children}</div>;
}
