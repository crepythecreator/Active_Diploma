import { useState } from "react";
import { attendanceRate, formatRate, type StatsOverview } from "@/entities/stats";
import { plural } from "@/shared/lib";
import styles from "./StatsCharts.module.css";

/**
 * «По направлениям»: полоса на направление - длина по числу записавшихся (сравнимы между собой),
 * синяя часть - пришли. Справа - мероприятий и пришедших; наведение - явка.
 */
export function CategoryBars({ rows }: { rows: StatsOverview["byCategory"] }) {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...rows.map((r) => r.registered));

  return (
    <section className={styles.card} aria-labelledby="categories-title">
      <div className={styles.cardHead}>
        <h2 id="categories-title" className={styles.cardTitle}>
          По направлениям
        </h2>
        <div className={styles.legend} aria-hidden="true">
          <span>
            <i className={styles.swatchPrimary} /> Пришли
          </span>
          <span>
            <i className={styles.swatchMuted} /> Остальные записавшиеся
          </span>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className={styles.empty}>За этот период мероприятий нет.</p>
      ) : (
        <ul className={styles.bars}>
          {rows.map((r) => {
            const rest = r.registered - r.attended;
            const details = `${r.name}: ${r.events} ${plural(r.events, ["мероприятие", "мероприятия", "мероприятий"])}, записались ${r.registered}, пришли ${r.attended}, явка ${formatRate(attendanceRate(r))}`;
            return (
              <li
                key={r.id}
                className={styles.barRow}
                aria-label={details}
                onPointerEnter={() => setHover(r.id)}
                onPointerLeave={() => setHover(null)}
              >
                <span className={styles.barLabel}>{r.name}</span>
                <span className={styles.barTrack}>
                  <span className={styles.barFill} style={{ width: `${(r.registered / max) * 100}%` }}>
                    {r.attended > 0 && <span className={styles.barPrimary} style={{ flexGrow: r.attended }} />}
                    {rest > 0 && <span className={styles.barMuted} style={{ flexGrow: rest }} />}
                  </span>
                </span>
                <span className={styles.barValue}>
                  {r.attended} из {r.registered}
                  <span className={styles.barSub}>
                    {r.events} {plural(r.events, ["мероприятие", "мероприятия", "мероприятий"])}
                  </span>
                </span>
                {hover === r.id && (
                  <span className={styles.barTooltip} role="tooltip">
                    Явка {formatRate(attendanceRate(r))} · записались {r.registered} · пришли {r.attended}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
