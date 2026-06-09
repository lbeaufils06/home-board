import type { SVGProps } from "react";

type Props = SVGProps<SVGSVGElement>;
const base = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const SearchIcon = (props: Props) => <svg {...base} {...props}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.2-3.2" /></svg>;
export const PlusIcon = (props: Props) => <svg {...base} {...props}><path d="M12 5v14M5 12h14" /></svg>;
export const GearIcon = (props: Props) => <svg {...base} {...props}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1A2 2 0 1 1 4.4 17l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1A2 2 0 1 1 7 4.4l.1.1a1.7 1.7 0 0 0 1.8.3h.2a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1A2 2 0 1 1 19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.8v.2a1.7 1.7 0 0 0 1.5 1h.1a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>;
export const MoonIcon = (props: Props) => <svg {...base} {...props}><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" /></svg>;
export const SunIcon = (props: Props) => <svg {...base} {...props}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" /></svg>;
export const PencilIcon = (props: Props) => <svg {...base} {...props}><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>;
export const TrashIcon = (props: Props) => <svg {...base} {...props}><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" /></svg>;
export const CloseIcon = (props: Props) => <svg {...base} {...props}><path d="M18 6 6 18M6 6l12 12" /></svg>;
export const CheckIcon = (props: Props) => <svg {...base} {...props}><path d="M20 6 9 17l-5-5" /></svg>;
export const ArrowIcon = (props: Props) => <svg {...base} {...props}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
export const ArrowUpIcon = (props: Props) => <svg {...base} {...props}><path d="m6 15 6-6 6 6" /></svg>;
export const ChevronIcon = (props: Props) => <svg {...base} {...props}><path d="m15 18-6-6 6-6" /></svg>;
export const LockIcon = (props: Props) => <svg {...base} {...props}><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>;
export const UnlockIcon = (props: Props) => <svg {...base} {...props}><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 9.9-1" /></svg>;
export const GlobeIcon = (props: Props) => <svg {...base} {...props}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>;
export const ImageIcon = (props: Props) => <svg {...base} {...props}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></svg>;
export const AlertIcon = (props: Props) => <svg {...base} {...props}><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></svg>;
