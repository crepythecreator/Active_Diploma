import { useState } from "react";
import type { StatsOverview } from "@/entities/stats";
import { plural } from "@/shared/lib";
import styles from "./StatsCharts.module.css";

const MONTHS = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const MONTHS_FULL = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

/** Шаг делений оси: 1, 2, 5, 10, 20, 50… — около четырёх делений */
function niceStep(max: number): number {
  const raw = Math.max(1, max / 4);
  const power = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
}

/** Все месяцы от первого до последнего, без пропусков (пустые — нулями) */
function fillMonths(rows: StatsOverview["byMonth"]): StatsOverview["byMonth"] {
  if (rows.length === 0) return [];
  const byKey = new Map(rows.map((r) => [r.month, r]));
  const [y0, m0] = rows[0].month.split("-").map(Number);
  const [y1, m1] = rows.at(-1)!.month.split("-").map(Number);
  const result: StatsOverview["byMonth"] = [];
  for (let y = y0, m = m0; y < y1 || (y === y1 && m <= m1); m === 12 ? ((m = 1), (y += 1)) : (m += 1)) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    result.push(
      byKey.get(key) ?? {
        month: key,
        events: 0,
        registered: 0,
        attended: 0,
        missed: 0,
        completedRegistered: 0,
      },
    );
  }
  return result;
}

const label = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return { short: MONTHS[m - 1], full: `${MONTHS_FULL[m - 1]} ${y}` };
};

/**
 * «По месяцам»: пары столбиков — записались (серый) и пришли (синий); наведение или касание — подробности месяца.
 * Ниже — таблица для скринридеров.
 */
export function MonthlyChart({ rows }: { rows: StatsOverview["byMonth"] }) {
  const [hover, setHover] = useState<number | null>(null);
  const months = fillMonths(rows);
  const max = Math.max(1, ...months.map((m) => m.registered));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).reverse();
  const hovered = hover === null ? null : months[hover];

  return (
    <section className={styles.card} aria-labelledby="monthly-title">
      <div className={styles.cardHead}>
        <h2 id="monthly-title" className={styles.cardTitle}>
          По месяцам
        </h2>
        <div className={styles.legend} aria-hidden="true">
          <span>
            <i className={styles.swatchMuted} /> Записались
          </span>
          <span>
            <i className={styles.swatchPrimary} /> Пришли
          </span>
        </div>
      </div>

      {months.length === 0 ? (
        <p className={styles.empty}>За этот период мероприятий нет.</p>
      ) : (
        <div className={styles.columnsChart} aria-hidden="true">
          <div className={styles.yAxis}>
            {ticks.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          <div className={styles.plot}>
            <div className={styles.gridLines}>
              {ticks.map((t) => (
                <i key={t} className={styles.gridLine} style={{ bottom: `${(t / top) * 100}%` }} />
              ))}
            </div>
            <div className={styles.columns}>
              {months.map((m, i) => (
                <div
                  key={m.month}
                  className={[styles.month, hover === i && styles.monthActive].filter(Boolean).join(" ")}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(null)}
                  onPointerDown={() => setHover(i)}
                >
                  <div className={styles.pair}>
                    <span className={styles.colMuted} style={{ height: `${(m.registered / top) * 100}%` }} />
                    <span className={styles.colPrimary} style={{ height: `${(m.attended / top) * 100}%` }} />
                  </div>
                  <span className={styles.monthLabel}>{label(m.month).short}</span>
                </div>
              ))}
            </div>
            {hovered && hover !== null && (
              <div className={styles.tooltip} style={{ left: `${((hover + 0.5) / months.length) * 100}%` }}>
                <strong>{label(hovered.month).full}</strong>
                <span>
                  {hovered.events} {plural(hovered.events, ["мероприятие", "мероприятия", "мероприятий"])}
                </span>
                <span>
                  Записались {hovered.registered} · пришли {hovered.attended}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Таблица не сжимается до 1px — прячем обёрткой, иначе она расширяет страницу на телефоне */}
      <div className="visually-hidden">
        <table>
          <caption>Мероприятия по месяцам</caption>
          <thead>
            <tr>
              <th scope="col">Месяц</th>
              <th scope="col">Мероприятий</th>
              <th scope="col">Записались</th>
              <th scope="col">Пришли</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.month}>
                <td>{label(m.month).full}</td>
                <td>{m.events}</td>
                <td>{m.registered}</td>
                <td>{m.attended}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
