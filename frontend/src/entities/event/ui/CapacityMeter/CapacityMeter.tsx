import { plural } from "@/shared/lib";
import { ProgressBar } from "@/shared/ui";
import styles from "./CapacityMeter.module.css";

export interface CapacityMeterProps {
  /** Сколько человек записалось */
  registered: number;
  /** Лимит мест; null — без ограничения */
  capacity: number | null;
  className?: string;
}

/** Заполненность мероприятия: «72 из 100 записались», процент, шкала и остаток мест */
export function CapacityMeter({ registered, capacity, className }: CapacityMeterProps) {
  const classes = [styles.root, className].filter(Boolean).join(" ");

  if (capacity === null) {
    // Без лимита шкала всегда полностью заполнена, процент не показываем
    return (
      <div className={classes}>
        <div className={styles.title}>
          {registered} {plural(registered, ["записался", "записались", "записались"])}
        </div>
        <ProgressBar value={100} aria-label="Без ограничения мест" />
        <div className={styles.caption}>Без ограничения мест</div>
      </div>
    );
  }

  const percent = capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 100;
  const left = Math.max(0, capacity - registered);
  const caption =
    left === 0
      ? "Мест нет"
      : `Осталось ${left} ${plural(left, ["место", "места", "мест"])}`;

  return (
    <div className={classes}>
      <div className={styles.header}>
        <span className={styles.title}>{registered} из {capacity} записались</span>
        <span className={styles.percent}>{percent}%</span>
      </div>
      <ProgressBar value={percent} aria-label={`Заполнено ${percent}%`} />
      <div className={styles.caption}>{caption}</div>
    </div>
  );
}
