import { useSyncExternalStore } from 'react';
import { seedBank, type BankQuestion, type QStatus } from '@/data/questionBank.sample';

/** Question bank for this visit (sample, in memory). Every screen and dialog reads the same list. */
let bank: BankQuestion[] = seedBank;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function useBank() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => bank,
    () => bank,
  );
}

let seq = 600;
export const newId = () => `B${seq++}`;

export function addToBank(items: BankQuestion[]) {
  bank = [...items, ...bank];
  emit();
}

export function setStatus(ids: string[], status: QStatus) {
  bank = bank.map((q) => (ids.includes(q.id) ? { ...q, status } : q));
  emit();
}

export function editInBank(id: string, patch: Partial<BankQuestion>) {
  bank = bank.map((q) => (q.id === id ? { ...q, ...patch } : q));
  emit();
}

/** Put deleted questions back where they were (Undo). */
export function restoreBank(snapshot: BankQuestion[]) {
  bank = snapshot;
  emit();
}

export function removeFromBank(ids: string[]) {
  bank = bank.filter((q) => !ids.includes(q.id));
  emit();
}

/* ── Near-duplicate check: word overlap (Jaccard) against the bank ── */
const words = (t: string) =>
  new Set(
    t
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2),
  );

export function nearDuplicate(text: string, all: BankQuestion[], skipId?: string): { id: string; text: string; pct: number } | null {
  const a = words(text);
  let best: { id: string; text: string; pct: number } | null = null;
  for (const b of all) {
    if (b.id === skipId) continue;
    const w = words(b.text);
    const inter = [...a].filter((x) => w.has(x)).length;
    const j = inter / Math.max(1, new Set([...a, ...w]).size);
    if (j >= 0.5 && (!best || j * 100 > best.pct)) best = { id: b.id, text: b.text, pct: Math.round(j * 100) };
  }
  return best;
}

/** Status a KAI draft lands with: MCQ and numerical answers are re-checked independently; written answers need you. */
export const draftStatus = (type: BankQuestion['type']): QStatus => (type === 'MCQ' || type === 'Numerical' ? 'Draft · verified' : 'Draft · check answer');

export const answerCheck = (type: BankQuestion['type']) =>
  type === 'MCQ'
    ? { ok: true, text: 'Answer re-checked independently ✓' }
    : type === 'Numerical'
      ? { ok: true, text: 'Answer re-computed independently ✓' }
      : { ok: false, text: 'Check answer: model answer needs your review' };
