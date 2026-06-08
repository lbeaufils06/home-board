import { useEffect, useState } from "react";

export function Hero({ visible }: { visible: boolean }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    if (!visible) return;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [visible]);
  if (!visible) return null;
  return <section className="hero">
    <div className="hero-clock">{now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</div>
    <div className="hero-date">{now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
  </section>;
}
