import { Link } from "react-router-dom";
import { eventPath, ROUTES } from "@/shared/config";
import { formatDayMonthLong, formatTimeRange, plural } from "@/shared/lib";
import { ArrowUpRightIcon, ButtonLink } from "@/shared/ui";
import styles from "./UpcomingRegistrations.module.css";

export interface UpcomingRegistration {
  /** id мероприятия */
  id: string;
  title: string;
  /** ISO */
  startsAt: string;
  endsAt: string;
  location: string | null;
}

export interface UpcomingRegistrationsProps {
  /** Предстоящие мероприятия, на которые студент записан, ближайшие первыми */
  items: UpcomingRegistration[];
  onCancel?: (eventId: string) => void;
  /** Мероприятие, запись на которое сейчас отменяется */
  cancellingId?: string;
  /** Ошибка отмены - показывается у своего мероприятия */
  error?: { eventId: string; message: string };
  className?: string;
}

/** «Ты в списке»: все предстоящие записи студента с отменой */
export function UpcomingRegistrations({ items, onCancel, cancellingId, error, className }: UpcomingRegistrationsProps) {
  return (
    <section className={[styles.root, className].filter(Boolean).join(" ")} aria-labelledby="upcoming-title">
      <header className={styles.header}>
        <h2 id="upcoming-title" className={styles.title}>
          Ты в списке
        </h2>
        {items.length > 0 && (
          <span className={styles.count}>
            {items.length} {plural(items.length, ["запись", "записи", "записей"])}
          </span>
        )}
      </header>

      {items.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>Записей пока нет</p>
          <p className={styles.emptyText}>Выбери, куда сходить, - всё, что скоро будет в университете, на доске.</p>
          <ButtonLink to={ROUTES.events} variant="white" rightIcon={<ArrowUpRightIcon />}>
            К мероприятиям
          </ButtonLink>
        </div>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.id} className={styles.item}>
              <p className={styles.when}>
                <time dateTime={item.startsAt}>{formatDayMonthLong(item.startsAt)}</time> ·{" "}
                {formatTimeRange(item.startsAt, item.endsAt)}
              </p>
              <h3 className={styles.itemTitle}>{item.title}</h3>
              {item.location && <p className={styles.where}>{item.location}</p>}
              <div className={styles.actions}>
                <Link to={eventPath(item.id)} className={styles.details}>
                  Подробнее
                  <ArrowUpRightIcon />
                </Link>
                {onCancel && (
                  <button
                    type="button"
                    className={styles.cancel}
                    onClick={() => onCancel(item.id)}
                    disabled={cancellingId === item.id}
                    aria-label={`Отменить запись: ${item.title}`}
                  >
                    {cancellingId === item.id ? "Отменяем…" : "Отменить запись"}
                  </button>
                )}
              </div>
              {error?.eventId === item.id && (
                <p className={styles.error} role="alert">
                  {error.message}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
