import { useMemo } from "react";

/** Декоративный штрихкод: рисунок стабильно выводится из строки (одинаковый код - одинаковые полосы) */
export function Barcode({ value, className }: { value: string; className?: string }) {
  const { bars, width } = useMemo(() => {
    let seed = 0;
    for (const ch of value) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) | 0;
    const next = () => {
      // mulberry32
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const result: { x: number; w: number }[] = [];
    let x = 0;
    for (let i = 0; i < 46; i++) {
      const w = 1 + Math.floor(next() * 3);
      result.push({ x, w });
      x += w + 1 + Math.floor(next() * 3);
    }
    return { bars: result, width: x };
  }, [value]);

  return (
    <svg className={className} viewBox={`0 0 ${width} 40`} preserveAspectRatio="none" aria-hidden="true">
      {bars.map((b) => (
        <rect key={b.x} x={b.x} y={0} width={b.w} height={40} fill="currentColor" />
      ))}
    </svg>
  );
}
