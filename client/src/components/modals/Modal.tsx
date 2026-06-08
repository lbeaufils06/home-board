import type { ReactNode } from "react";

export function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return <div className="modal-wrap open"><div className="modal-scrim" onClick={onClose} /><div className="modal">{children}</div></div>;
}
