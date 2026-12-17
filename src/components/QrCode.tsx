import { useMemo } from 'react';

/**
 * Prototype QR code: a 25×25 grid with the three corner finder squares and modules seeded from `value`, so each
 * ticket draws the same pattern every time. Looks like a QR; it is not a scannable encoding (SAMPLE).
 */
export function QrCode({ value, size = 120, label }: { value: string; size?: number; label: string }) {
  const N = 25;
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const ch of value) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const rand = () => {
      h ^= h << 13;
      h ^= h >>> 17;
      h ^= h << 5;
      return (h >>> 0) / 4294967296;
    };
    const finder = (r: number, c: number) => {
      const inBox = (r0: number, c0: number) => r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7;
      for (const [r0, c0] of [[0, 0], [0, N - 7], [N - 7, 0]]) {
        if (inBox(r0, c0)) {
          const y = r - r0;
          const x = c - c0;
          return y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4) ? 1 : 0;
        }
        // Quiet ring around each finder
        if (r >= r0 - 1 && r <= r0 + 7 && c >= c0 - 1 && c <= c0 + 7) return 0;
      }
      return -1;
    };
    const out: [number, number][] = [];
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const f = finder(r, c);
        if (f === 1 || (f === -1 && rand() < 0.5)) out.push([r, c]);
      }
    return out;
  }, [value]);

  return (
    <svg width={size} height={size} viewBox={`-1 -1 ${N + 2} ${N + 2}`} role="img" aria-label={label} shapeRendering="crispEdges" style={{ background: '#fff', borderRadius: 8 }}>
      {cells.map(([r, c]) => (
        <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0b1220" />
      ))}
    </svg>
  );
}
