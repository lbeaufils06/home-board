import { useEffect, useState } from "react";
import { ArrowUpIcon } from "@/components/icons";

const SHOW_AFTER = 300;

export function ScrollToTop({ hidden }: { hidden: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setVisible(window.scrollY > SHOW_AFTER);
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <button
      type="button"
      className={`scroll-top${visible && !hidden ? " visible" : ""}`}
      title="Revenir en haut"
      aria-label="Revenir en haut"
      tabIndex={visible && !hidden ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      <ArrowUpIcon />
    </button>
  );
}
