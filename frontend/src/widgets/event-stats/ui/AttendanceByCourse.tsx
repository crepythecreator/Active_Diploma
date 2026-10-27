import { useState } from "react";
import { formatPercent, type EventStats } from "../lib/eventStats";
import styles from "./EventStats.module.css";

/**
 * «Явка по курсам»: полоса на курс - пришли (синим), не пришли (серым) и без отметки (светлым), длина - сколько записалось
 * (полосы сравнимы между собой). Справа - «14 из 18»; наведение - подробности с процентом.
 */
export function AttendanceByCourse({ rows }: { rows: EventStats["byCourse"] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...rows.map((r) => r.registered));

  return (
    <section className={styles.card} aria-labelledby="by-course-title">
      <div className={styles.cardHead}>
        <h2 id="by-course-title" className={styles.cardTitle}>
          Явка по курсам
        </h2>
        <div className={styles.legend} aria-hidden="true">
          <span>
            <i className={styles.swatchAttended} /> Пришли
          </span>
          <span>
            <i className={styles.swatchMissed} /> Не пришли
          </span>
          <span>
            <i className={styles.swatchUnmarked} /> Без отметки
          </span>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className={styles.empty}>Никто не записался.</p>
      ) : (
        <ul className={styles.bars}>
          {rows.map((r, i) => {
            const label = r.course === null ? "Без курса" : `${r.course} курс`;
            const unmarked = r.registered - r.attended - r.missed;
            const details =
              `${label}: пришли ${r.attended} из ${r.registered} (${formatPercent(r.attended / r.registered)})` +
              (r.missed > 0 ? `, не пришли ${r.missed}` : "") +
              (unmarked > 0 ? `, без отметки ${unmarked}` : "");
            return (
              <li
                key={label}
                className={styles.barRow}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                aria-label={details}
              >
                <span className={styles.barLabel}>{label}</span>
                <span className={styles.barTrack} style={{ width: `${(r.registered / max) * 100}%` }}>
                  {r.attended > 0 && <span className={styles.barAttended} style={{ flexGrow: r.attended }} />}
                  {r.missed > 0 && <span className={styles.barMissed} style={{ flexGrow: r.missed }} />}
                  {unmarked > 0 && <span className={styles.barUnmarked} style={{ flexGrow: unmarked }} />}
                </span>
                <span className={styles.barValue}>
                  {r.attended} из {r.registered}
                </span>
                {hover === i && (
                  <span className={styles.barTooltip} role="tooltip">
                    {details}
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
