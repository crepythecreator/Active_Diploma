import { formatDayMonthLong, formatEventDateTime } from "@/shared/lib";
import { ArrowUpRightIcon, Button, ButtonLink, CalendarIcon, CheckIcon, MapPinIcon, Tag } from "@/shared/ui";
import type { EventDto } from "../../model/types";
import { CapacityMeter } from "../CapacityMeter";
import styles from "./EventCard.module.css";

export type EventCardData = Pick<
  EventDto,
  | "id"
  | "title"
  | "description"
  | "coverUrl"
  | "startsAt"
  | "endsAt"
  | "location"
  | "capacity"
  | "registeredCount"
  | "category"
  | "myRegistrationStatus"
>;

export interface EventCardProps {
  event: EventCardData;
  /** Страница/модалка события */
  detailsHref: string;
  /** Нажатие «Участвовать» (запись — фича event-register) */
  onParticipate?: (eventId: string) => void;
  /** Запрос записи выполняется */
  participating?: boolean;
  className?: string;
}

type Participation = "available" | "registered" | "full" | "closed";

/** Что можно сделать с событием прямо сейчас */
function getParticipation(event: EventCardData, now = new Date()): Participation {
  if (event.myRegistrationStatus === "REGISTERED" || event.myRegistrationStatus === "ATTENDED") return "registered";
  if (new Date(event.startsAt) <= now) return "closed";
  if (event.capacity !== null && event.registeredCount >= event.capacity) return "full";
  return "available";
}

const LABEL: Record<Participation, string> = {
  available: "Участвовать",
  registered: "Вы записаны",
  full: "Мест нет",
  closed: "Запись закрыта",
};

/**
 * Карточка события на доске. Раскладка — по ширине самой карточки (container query, 720px):
 * широкая — обложка | описание | места и действия (высота 234px), узкая — вертикальная (570px).
 */
export function EventCard({ event, detailsHref, onParticipate, participating = false, className }: EventCardProps) {
  const participation = getParticipation(event);

  return (
    <article className={[styles.root, className].filter(Boolean).join(" ")}>
      <div className={styles.card}>
        <div className={styles.cover}>
          {event.coverUrl ? <img src={event.coverUrl} alt="" loading="lazy" /> : <div className={styles.coverEmpty} />}
          <time className={styles.ticket} dateTime={event.startsAt}>
            {formatDayMonthLong(event.startsAt)}
          </time>
        </div>

        <div className={styles.body}>
          <Tag className={styles.tag}>{event.category.name}</Tag>
          <h3 className={styles.title}>{event.title}</h3>
          <p className={styles.description}>{event.description}</p>
          <ul className={styles.details}>
            <li>
              <CalendarIcon />
              {formatEventDateTime(event.startsAt, event.endsAt)}
            </li>
            {event.location && (
              <li>
                <MapPinIcon />
                {event.location}
              </li>
            )}
          </ul>
        </div>

        <div className={styles.aside}>
          <CapacityMeter registered={event.registeredCount} capacity={event.capacity} />
          <div className={styles.actions}>
            <Button
              className={styles.participate}
              variant={participation === "available" ? "primary" : "outline"}
              rightIcon={participation === "registered" ? <CheckIcon width={16} height={16} /> : undefined}
              disabled={participation !== "available" || participating}
              onClick={() => onParticipate?.(event.id)}
            >
              {participating ? "Записываем…" : LABEL[participation]}
            </Button>
            <ButtonLink
              className={styles.details_link}
              to={detailsHref}
              variant="outline"
              rightIcon={<ArrowUpRightIcon />}
              aria-label={`Подробнее: ${event.title}`}
            >
              Подробнее
            </ButtonLink>
          </div>
        </div>
      </div>
    </article>
  );
}
