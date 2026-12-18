export const NETWORK_LOCK_OPTIONS = [
  "Openline (Factory Unlocked)",
  "Globe",
  "Smart",
  "DITO",
  "Dual (Globe + Smart)",
] as const;

export type NetworkLock = (typeof NETWORK_LOCK_OPTIONS)[number];

const SHORT_LABELS: Record<string, string> = {
  "Openline (Factory Unlocked)": "Openline",
  "Dual (Globe + Smart)": "Dual (Globe+Smart)",
};

export function networkLockShort(value: string | null | undefined): string | null {
  if (!value) return null;
  // Return short label if defined, otherwise abbreviate intelligently
  if (SHORT_LABELS[value]) return SHORT_LABELS[value];
  
  // Fallback: take first word or first 10 chars
  const words = value.split(" ");
  if (words.length > 1) {
    return words.map(w => w[0]).join("").toUpperCase(); // e.g., "Globe Smart" -> "GS"
  }
  return value.length > 10 ? value.slice(0, 10) + "…" : value;
}