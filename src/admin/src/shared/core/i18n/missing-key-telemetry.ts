export type MissingKeyEvent = {
  lng: string;
  ns: string;
  key: string;
  at: number;
};

const seen = new Set<string>();
const recent: MissingKeyEvent[] = [];
const MAX_RECENT = 100;
const reporters = new Set<(event: MissingKeyEvent) => void>();

function fingerprint(lng: string, ns: string, key: string): string {
  return `${lng}::${ns}::${key}`;
}

export function reportMissingKey(
  lngs: readonly string[],
  ns: string,
  key: string,
): void {
  const lng = lngs[0] ?? 'unknown';
  const id = fingerprint(lng, ns, key);
  if (seen.has(id)) return;
  seen.add(id);

  const event: MissingKeyEvent = { lng, ns, key, at: Date.now() };
  recent.push(event);
  if (recent.length > MAX_RECENT) recent.shift();

  if (typeof console !== 'undefined') {
    console.warn('[i18n] missing key', { lng, ns, key });
  }

  for (const report of reporters) {
    try {
      report(event);
    } catch {
      // Never let telemetry break the UI.
    }
  }
}

export function onMissingI18nKey(
  reporter: (event: MissingKeyEvent) => void,
): () => void {
  reporters.add(reporter);
  return () => {
    reporters.delete(reporter);
  };
}

export function getRecentMissingI18nKeys(): readonly MissingKeyEvent[] {
  return recent;
}

export function clearMissingI18nKeyTelemetry(): void {
  seen.clear();
  recent.length = 0;
}
