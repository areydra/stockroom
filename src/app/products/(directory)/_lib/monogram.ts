export function getMonogram(title: string): string {
  const trimmed = title.trim();
  if (trimmed.length === 0) return "";

  const words = trimmed.split(/\s+/).filter((word) => word.length > 0 && !/^\d+$/.test(word));

  if (words.length === 0) return trimmed.slice(0, 2).toUpperCase();

  const first = words[0] ?? "";
  const second = words[1];

  if (second === undefined) return first.slice(0, 2).toUpperCase();

  return `${first.slice(0, 1)}${second.slice(0, 1)}`.toUpperCase();
}
