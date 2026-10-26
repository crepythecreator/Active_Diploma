import styles from "./StatsCharts.module.css";

export interface KpiTile {
  label: string;
  value: string;
  note?: string;
}

/** Ряд главных цифр: 2 колонки на телефоне, 3 на планшете, все в ряд на ПК */
export function KpiTiles({ items, label }: { items: KpiTile[]; label: string }) {
  return (
    <ul className={styles.tiles} aria-label={label}>
      {items.map((t) => (
        <li key={t.label} className={styles.tile}>
          <span className={styles.tileLabel}>{t.label}</span>
          <span className={styles.tileValue}>{t.value}</span>
          {t.note && <span className={styles.tileNote}>{t.note}</span>}
        </li>
      ))}
    </ul>
  );
}
