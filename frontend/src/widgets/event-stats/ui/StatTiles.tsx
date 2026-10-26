import { formatPercent, type EventStats } from "../lib/eventStats";
import styles from "./EventStats.module.css";

interface Tile {
  label: string;
  value: string;
  note?: string;
}

/** Главные цифры итогов: пришли, не пришли, явка, записались, начислено баллов, отменили */
export function StatTiles({ stats, points }: { stats: EventStats; points: number }) {
  const tiles: Tile[] = [
    {
      label: "Пришли",
      value: String(stats.attended),
      note: stats.unmarked > 0 ? `ещё ${stats.unmarked} без отметки` : "все отмечены",
    },
    {
      label: "Не пришли",
      value: String(stats.missed),
      note: "отмечено организатором",
    },
    {
      label: "Явка",
      value: stats.attendanceRate === null ? "—" : formatPercent(stats.attendanceRate),
      note: `${stats.attended} из ${stats.registered} записавшихся`,
    },
    {
      label: "Записались",
      value: String(stats.registered),
      note:
        stats.capacity === null || stats.fillRate === null
          ? "без лимита мест"
          : `${formatPercent(stats.fillRate)} из ${stats.capacity} мест`,
    },
    {
      label: "Начислено баллов",
      value: stats.pointsAwarded.toLocaleString("ru-RU"),
      note: points > 0 ? `по ${points} за участие` : "баллы не начислялись",
    },
    {
      label: "Отменили запись",
      value: String(stats.canceled),
      note: stats.canceled > 0 ? "отказались до начала" : "никто не отказался",
    },
  ];

  return (
    <ul className={styles.tiles} aria-label="Итоги в цифрах">
      {tiles.map((t) => (
        <li key={t.label} className={styles.tile}>
          <span className={styles.tileLabel}>{t.label}</span>
          <span className={styles.tileValue}>{t.value}</span>
          {t.note && <span className={styles.tileNote}>{t.note}</span>}
        </li>
      ))}
    </ul>
  );
}
