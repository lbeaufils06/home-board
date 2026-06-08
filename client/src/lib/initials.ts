export function initials(text: string): string {
  const words = text.match(/[\p{L}\p{N}]+/gu) ?? [];

  if (words.length > 1) {
    const first = words[0] ?? "";
    const second = words[1] ?? "";
    return `${first[0] ?? ""}${second[0] ?? ""}`.toUpperCase();
  }

  return (words[0]?.slice(0, 2) || "?").toUpperCase();
}
