import { Link } from "react-router-dom";
import { eventPath, ROUTES } from "@/shared/config";
import { formatDayMonthLong, formatTimeRange } from "@/shared/lib";
import { ArrowUpRightIcon } from "@/shared/ui";
import styles from "./UpcomingEventCard.module.css";

export interface UpcomingEvent {
  id: string;
  title: string;
  description: string;
  /** ISO */
  startsAt: string;
  endsAt: string;
  location: string | null;
}

export interface UpcomingEventCardProps {
  /** Ближайшее мероприятие, на которое записан; null — записей нет */
  event: UpcomingEvent | null;
  className?: string;
}

/** «Ты в списке»: ближайшее мероприятие, на которое студент записан. Вся карточка — ссылка на событие */
export function UpcomingEventCard({ event, className }: UpcomingEventCardProps) {
  const classes = [styles.card, className].filter(Boolean).join(" ");

  if (!event) {
    return (
      <section className={classes}>
        <p className={styles.eyebrow}>Ближайшие планы</p>
        <h2 className={styles.emptyTitle}>Записей пока нет</h2>
        <p className={styles.note}>
          Загляни на <Link to={ROUTES.events}>доску мероприятий</Link> — там всё, что скоро будет в университете.
        </p>
      </section>
    );
  }

  return (
    <section className={classes}>
      <p className={styles.eyebrow}>Ты в списке</p>
      <ArrowUpRightIcon className={styles.arrow} />
      <h2 className={styles.title}>
        {/* Растянутая ссылка: кликабельна вся карточка */}
        <Link to={eventPath(event.id)} className={styles.link}>
          {event.title}
        </Link>
      </h2>
      <p className={styles.when}>
        <time dateTime={event.startsAt}>{formatDayMonthLong(event.startsAt)}</time> ·{" "}
        {formatTimeRange(event.startsAt, event.endsAt)}
      </p>
      {event.location && <p className={styles.where}>{event.location}</p>}
      <p className={styles.note}>{event.description}</p>
    </section>
  );
}
