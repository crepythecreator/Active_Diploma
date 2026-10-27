import { formatDayMonthLong, formatDuration } from "@/shared/lib";
import { Alert, Button } from "@/shared/ui";
import type { EventWindow } from "../model/form";
import styles from "./ScheduleStep.module.css";

export interface EventTimeNoticeProps {
  window: EventWindow | null;
  /** Перейти к шагу «Когда и где», если время ещё не указано */
  onSetTime?: () => void;
}

/** «Время события: 15:00–17:00 · 7 ноября, суббота · 2 часа» - рамки, в которые укладывается программа */
export function EventTimeNotice({ window, onSetTime }: EventTimeNoticeProps) {
  if (!window) {
    return (
      <Alert variant="info">
        <strong className={styles.noticeTitle}>Время события ещё не указано</strong>
        <span className={styles.noticeText}>
          Пункты программы должны уложиться в него - укажите дату и время на шаге «Когда и где».
        </span>
        {onSetTime && (
          <Button variant="text" className={styles.noticeAction} onClick={onSetTime}>
            Указать время
          </Button>
        )}
      </Alert>
    );
  }

  const start = new Date(`${window.date}T${window.start}`);
  const end = new Date(`${window.date}T${window.end}`);
  const weekday = start.toLocaleDateString("ru-RU", { weekday: "long" });
  return (
    <Alert variant="info">
      <strong className={styles.noticeTitle}>
        Время события: {window.start}–{window.end}
      </strong>
      <span className={styles.noticeText}>
        {formatDayMonthLong(start)}, {weekday} · {formatDuration(start, end)}. Пункты программы должны уложиться в это
        время.
      </span>
    </Alert>
  );
}
