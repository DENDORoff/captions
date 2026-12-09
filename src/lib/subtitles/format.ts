export type Cue = {
  startMs: number;
  endMs: number;
  text: string;
  words?: Array<{ startMs: number; endMs: number; text: string }> | null;
};

function pad(n: number, size: number) {
  return String(n).padStart(size, '0');
}

export function msToSrtTime(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const h = Math.floor(clamped / 3600000);
  const m = Math.floor((clamped % 3600000) / 60000);
  const s = Math.floor((clamped % 60000) / 1000);
  const milli = clamped % 1000;
  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)},${pad(milli, 3)}`;
}

export function msToVttTime(ms: number): string {
  return msToSrtTime(ms).replace(',', '.');
}

export function toSrt(cues: Cue[]): string {
  return cues.map((c, i) => `${i + 1}\n${msToSrtTime(c.startMs)} --> ${msToSrtTime(c.endMs)}\n${c.text.trim()}\n`).join('\n');
}

export function toVtt(cues: Cue[]): string {
  const body = cues.map((c) => `${msToVttTime(c.startMs)} --> ${msToVttTime(c.endMs)}\n${c.text.trim()}\n`).join('\n');
  return `WEBVTT\n\n${body}`;
}

export function parseSrt(input: string): Cue[] {
  const blocks = input.replace(/\r/g, '').trim().split(/\n\n+/);
  const cues: Cue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').filter(Boolean);
    if (lines.length < 2) continue;
    const timeLineIndex = lines.findIndex(l => l.includes('-->'));
    if (timeLineIndex === -1) continue;
    const timeLine = lines[timeLineIndex];
    const [a, b] = timeLine.split('-->').map(s => s.trim());
    const startMs = parseTimeToMs(a);
    const endMs = parseTimeToMs(b);
    const text = lines.slice(timeLineIndex + 1).join('\n').trim();
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs && text) {
      cues.push({ startMs, endMs, text });
    }
  }
  return cues;
}

export function parseVtt(input: string): Cue[] {
  const cleaned = input.replace(/^WEBVTT[^\n]*\n+/i, '');
  return parseSrt(cleaned.replace(/\./g, ','));
}

export function parseTimeToMs(value: string): number {
  const v = value.trim().replace(',', '.');
  const m = v.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})\.(\d{1,3})$/);
  if (!m) return NaN;
  const h = Number(m[1] || 0);
  const min = Number(m[2]);
  const s = Number(m[3]);
  const ms = Number((m[4] || '0').padEnd(3, '0'));
  return ((h * 60 + min) * 60 + s) * 1000 + ms;
}

export function normalizeCues(cues: Cue[]): Cue[] {
  return cues
    .filter(c => c.text.trim() && c.endMs > c.startMs && c.startMs >= 0)
    .sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs)
    .map((c, i) => ({ ...c, text: c.text.trim(), index: i } as Cue & { index: number }));
}
