import type { Person } from '../../shared/model';
import type { ModelIndex } from './modelIndex';

export const TIME_HALF_WINDOW = 12;
export const TIME_TICK = 25;

const usable = (y: number | undefined, now: number): y is number => y !== undefined && y >= 1500 && y <= now;

export function scopePeople(index: ModelIndex, familyId: string, village: boolean): Person[] {
  return village ? index.model.people : index.model.people.filter((p) => p.familyId === familyId);
}

export function timeRange(people: Person[], now = new Date().getUTCFullYear()): { min: number; max: number } | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of people) {
    const y = p.birth?.year;
    if (!usable(y, now)) continue;
    if (y < lo) lo = y;
    if (y > hi) hi = y;
  }
  if (!Number.isFinite(lo)) return null;
  const min = Math.floor(lo / TIME_TICK) * TIME_TICK;
  const max = Math.max(min + TIME_TICK, Math.ceil(hi / TIME_TICK) * TIME_TICK);
  return { min, max };
}

export function inWindow(p: Person, year: number): boolean {
  const y = p.birth?.year;
  return y !== undefined && Math.abs(y - year) <= TIME_HALF_WINDOW;
}

export function bornAround(people: Person[], year: number): { ids: string[]; target: string | null } {
  const ids: string[] = [];
  let target: string | null = null;
  let best = Infinity;
  for (const p of people) {
    if (!inWindow(p, year)) continue;
    ids.push(p.id);
    const d = Math.abs(p.birth!.year! - year);
    if (d < best) {
      best = d;
      target = p.id;
    }
  }
  return { ids, target };
}

export function ticks(min: number, max: number, every = TIME_TICK): number[] {
  const out: number[] = [];
  for (let y = Math.ceil(min / every) * every; y <= max; y += every) out.push(y);
  return out;
}
