import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";

export function Hero({ visible, timeZone }: { visible: boolean; timeZone: string }) {
  const { locale } = useI18n();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    if (!visible) return;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [visible]);
  if (!visible) return null;
  return <section className="hero">
    <div className="hero-clock">{now.toLocaleTimeString(locale, { timeZone, hour: "2-digit", minute: "2-digit" })}</div>
    <div className="hero-date">{now.toLocaleDateString(locale, { timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
  </section>;
}
