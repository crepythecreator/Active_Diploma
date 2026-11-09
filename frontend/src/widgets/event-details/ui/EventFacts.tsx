import { formatPollWindow, type EventDto } from "@/entities/event";
import { formatDayMonthTime, formatFullDate, formatTimeRange } from "@/shared/lib";
import { CalendarIcon, MapPinIcon } from "@/shared/ui";
import styles from "./EventFacts.module.css";

export interface EventFactsProps {
  event: Pick<
    EventDto,
    "startsAt" | "endsAt" | "location" | "locationDetails" | "format" | "onlineUrl" | "myRegistrationStatus"
  > &
    Partial<Pick<EventDto, "type" | "status">>;
}

/** Когда и где: дата с временем, место с уточнением (для онлайна - ссылка после записи) */
export function EventFacts({ event }: EventFactsProps) {
  // Голосование: только сроки - места нет
  if (event.type === "POLL") {
    return (
      <ul className={styles.facts}>
        <li className={styles.fact}>
          <CalendarIcon className={styles.icon} />
          <div>
            <span className={styles.primary}>{formatPollWindow({ status: event.status ?? "ACTIVE", ...event })}</span>
            <span className={styles.secondary}>
              {formatDayMonthTime(event.startsAt)} – {formatDayMonthTime(event.endsAt)}
            </span>
          </div>
        </li>
      </ul>
    );
  }

  const registered = event.myRegistrationStatus === "REGISTERED" || event.myRegistrationStatus === "ATTENDED";
  const onlineHint =
    event.format === "OFFLINE"
      ? null
      : registered && event.onlineUrl
        ? (
            <a href={event.onlineUrl} target="_blank" rel="noreferrer">
              Ссылка для подключения
            </a>
          )
        : event.format === "ONLINE"
          ? "Ссылка появится после записи"
          : "Можно подключиться онлайн";

  return (
    <ul className={styles.facts}>
      <li className={styles.fact}>
        <CalendarIcon className={styles.icon} />
        <div>
          <time className={styles.primary} dateTime={event.startsAt}>
            {formatFullDate(event.startsAt)}
          </time>
          <span className={styles.secondary}>{formatTimeRange(event.startsAt, event.endsAt)}</span>
        </div>
      </li>
      <li className={styles.fact}>
        <MapPinIcon className={styles.icon} />
        <div>
          <span className={styles.primary}>{event.location ?? "Онлайн"}</span>
          {(event.locationDetails || onlineHint) && (
            <span className={styles.secondary}>{event.locationDetails ?? onlineHint}</span>
          )}
        </div>
      </li>
    </ul>
  );
}
