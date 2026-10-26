import { useRef, useState, type PointerEvent } from "react";
import { formatDayMonth, formatDayMonthLong, plural, useElementWidth } from "@/shared/lib";
import type { DayPoint } from "../lib/eventStats";
import styles from "./EventStats.module.css";

const HEIGHT = 200;
const PAD = { top: 16, right: 36, bottom: 28, left: 32 };

/** Шаг делений оси: 1, 2, 5, 10, 20, 50… — чтобы делений было около трёх */
function niceStep(max: number): number {
  const raw = Math.max(1, max / 3);
  const power = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
}

/** Не больше count подписей дат, первая и последняя — всегда */
function tickIndexes(length: number, count: number): number[] {
  if (length <= count) return Array.from({ length }, (_, i) => i);
  const step = (length - 1) / (count - 1);
  return Array.from({ length: count }, (_, i) => Math.round(i * step));
}

const people = (n: number) => `${n} ${plural(n, ["человек", "человека", "человек"])}`;

/**
 * «Как шла запись»: сколько человек записано к каждому дню (накопительно, без отменивших) — площадь с линией,
 * в конце — итог. Наведение (или касание) показывает день: сколько добавилось и сколько всего.
 */
export function RegistrationsChart({ days }: { days: DayPoint[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(boxRef);
  const [hover, setHover] = useState<number | null>(null);

  const max = Math.max(1, ...days.map((d) => d.total));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (days.length > 1 ? (i / (days.length - 1)) * plotW : plotW / 2);
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);

  const line = days.map((d, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(d.total)}`).join(" ");
  const area = days.length > 0 ? `${line} L${x(days.length - 1)},${y(0)} L${x(0)},${y(0)} Z` : "";
  const last = days.length - 1;

  const pick = (e: PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = days.length > 1 ? (e.clientX - box.left) / box.width : 0;
    setHover(Math.min(last, Math.max(0, Math.round(ratio * last))));
  };

  const hovered = hover === null ? null : days[hover];

  return (
    <section className={styles.card} aria-labelledby="registrations-chart-title">
      <div className={styles.cardHead}>
        <h2 id="registrations-chart-title" className={styles.cardTitle}>
          Как шла запись
        </h2>
        <span className={styles.caption}>Записано к каждому дню, без отменивших</span>
      </div>

      {days.length === 0 ? (
        <p className={styles.empty}>Никто не записался.</p>
      ) : (
        <div ref={boxRef} className={styles.chartBox}>
          {width > 0 && (
            <svg width={width} height={HEIGHT} className={styles.chart} aria-hidden="true">
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className={styles.grid} />
                  <text x={PAD.left - 8} y={y(t)} className={styles.axisText} textAnchor="end" dominantBaseline="middle">
                    {t}
                  </text>
                </g>
              ))}
              {tickIndexes(days.length, width < 420 ? 3 : 5).map((i) => (
                <text
                  key={i}
                  x={x(i)}
                  y={HEIGHT - 8}
                  className={styles.axisText}
                  textAnchor={days.length === 1 ? "middle" : i === 0 ? "start" : i === last ? "end" : "middle"}
                >
                  {formatDayMonth(days[i].date)}
                </text>
              ))}

              <path d={area} className={styles.area} />
              <path d={line} className={styles.line} />

              {hovered && hover !== null && (
                <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={y(0)} className={styles.crosshair} />
              )}
              <circle cx={x(hover ?? last)} cy={y((hovered ?? days[last]).total)} r={5} className={styles.dot} />
              {hover === null && (
                <text x={x(last) + 10} y={y(days[last].total)} className={styles.endLabel} dominantBaseline="middle">
                  {days[last].total}
                </text>
              )}

              <rect
                x={PAD.left}
                y={0}
                width={plotW}
                height={HEIGHT}
                fill="transparent"
                onPointerMove={pick}
                onPointerDown={pick}
                onPointerLeave={() => setHover(null)}
              />
            </svg>
          )}

          {hovered && hover !== null && (
            <div
              className={styles.tooltip}
              style={{ left: Math.min(Math.max(x(hover), 80), width - 80), top: Math.max(0, y(hovered.total) - 64) }}
            >
              <strong>{formatDayMonthLong(hovered.date)}</strong>
              <span>
                {hovered.added > 0 ? `+${people(hovered.added)}` : "без новых записей"} · всего {hovered.total}
              </span>
            </div>
          )}

          {/* Таблица не сжимается до 1px — прячем обёрткой, иначе она расширяет страницу на телефоне */}
          <div className="visually-hidden">
            <table>
              <caption>Запись по дням</caption>
              <thead>
                <tr>
                  <th scope="col">День</th>
                  <th scope="col">Записались</th>
                  <th scope="col">Всего</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date.getTime()}>
                    <td>{formatDayMonthLong(d.date)}</td>
                    <td>{d.added}</td>
                    <td>{d.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
