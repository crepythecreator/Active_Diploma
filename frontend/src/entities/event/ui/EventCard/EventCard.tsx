import { formatDayMonthLong, formatEventDateTime, plural } from "@/shared/lib";
import { ArrowUpRightIcon, Button, ButtonLink, CalendarIcon, CheckIcon, MapPinIcon, Tag } from "@/shared/ui";
import { getParticipation, PARTICIPATION_LABEL } from "../../model/participation";
import { formatPollWindow, getPollPhase, POLL_LABEL } from "../../model/poll";
import type { EventDto } from "../../model/types";
import { CapacityMeter } from "../CapacityMeter";
import { EventTicketCover } from "../EventTicketCover";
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
  | "registrationDeadline"
  | "kind"
  | "format"
  | "registeredCount"
  | "category"
  | "myRegistrationStatus"
  | "type"
  | "poll"
  | "status"
>;

export interface EventCardProps {
  event: EventCardData;
  /** Страница/модалка события */
  detailsHref: string;
  /** state ссылки «Подробнее» - например, открыть событие модалкой поверх доски */
  detailsState?: unknown;
  /** Нажатие «Участвовать» (запись - фича event-register) */
  onParticipate?: (eventId: string) => void;
  /** Запрос записи выполняется */
  participating?: boolean;
  /** Почему не получилось записаться: «Мест нет» */
  error?: string;
  /** Пользователь собирается открыть подробности (навёл или сфокусировал «Подробнее») - можно подгрузить заранее */
  onDetailsIntent?: (eventId: string) => void;
  className?: string;
}

/**
 * Карточка события на доске. Раскладка - по ширине самой карточки (container query, 720px):
 * широкая - обложка | описание | места и действия (высота 234px), узкая - вертикальная (570px).
 */
export function EventCard({
  event,
  detailsHref,
  detailsState,
  onParticipate,
  participating = false,
  error,
  onDetailsIntent,
  className,
}: EventCardProps) {
  const participation = getParticipation(event);
  const isPoll = event.type === "POLL";

  return (
    <article className={[styles.root, className].filter(Boolean).join(" ")}>
      <div className={styles.card}>
        <div className={styles.cover}>
          {event.coverUrl ? (
            <>
              {/* Обложка проявляется после загрузки, а не прорисовывается кусками */}
              <img src={event.coverUrl} alt="" loading="lazy" onLoad={(e) => e.currentTarget.classList.add(styles.loaded)} />
              <time className={styles.ticket} dateTime={event.startsAt}>
                {formatDayMonthLong(event.startsAt)}
              </time>
            </>
          ) : (
            // Без своей обложки - «билет» с названием, датой и временем (как в превью редактора)
            <EventTicketCover event={event} />
          )}
        </div>

        <div className={styles.body}>
          <div className={styles.tags}>
            <Tag className={styles.tag}>{event.category.name}</Tag>
            {isPoll && <Tag variant="muted">{POLL_LABEL}</Tag>}
          </div>
          <h3 className={styles.title}>{event.title}</h3>
          <p className={styles.description}>{event.description}</p>
          <ul className={styles.details}>
            <li>
              <CalendarIcon />
              {isPoll ? formatPollWindow(event) : formatEventDateTime(event.startsAt, event.endsAt)}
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
          {isPoll ? (
            <PollAside event={event} detailsHref={detailsHref} detailsState={detailsState} onDetailsIntent={onDetailsIntent} />
          ) : (
          <>
          <CapacityMeter registered={event.registeredCount} capacity={event.capacity} />
          <div className={styles.actions}>
            <Button
              className={styles.participate}
              variant={participation === "available" ? "primary" : "outline"}
              rightIcon={participation === "registered" || participation === "attended" ? <CheckIcon width={16} height={16} /> : undefined}
              disabled={participation !== "available" || participating}
              onClick={() => onParticipate?.(event.id)}
            >
              {participating ? "Записываем…" : PARTICIPATION_LABEL[participation]}
            </Button>
            <ButtonLink
              className={styles.details_link}
              to={detailsHref}
              state={detailsState}
              onPointerEnter={() => onDetailsIntent?.(event.id)}
              onFocus={() => onDetailsIntent?.(event.id)}
              variant="outline"
              rightIcon={<ArrowUpRightIcon />}
              aria-label={`Подробнее: ${event.title}`}
            >
              Подробнее
            </ButtonLink>
          </div>
          {/* После ошибки карточка обновляется: если она уже объясняет причину («Мест нет»), текст не дублируем */}
          {error && participation !== "full" && participation !== "closed" && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          </>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Правая часть карточки голосования: сколько проголосовало и одна кнопка - голосовать (или смотреть итоги)
 * на странице голосования; голос отдаётся там, где виден вопрос и варианты.
 */
function PollAside({
  event,
  detailsHref,
  detailsState,
  onDetailsIntent,
}: Pick<EventCardProps, "event" | "detailsHref" | "detailsState" | "onDetailsIntent">) {
  const poll = event.poll;
  const voters = poll?.votersCount ?? 0;
  const voted = (poll?.myOptionIds.length ?? 0) > 0;
  const phase = getPollPhase(event);
  const label =
    phase === "closed" ? "Итоги голосования"
    : phase === "upcoming" ? "Подробнее"
    : voted ? "Вы проголосовали"
    : "Проголосовать";

  return (
    <>
      <p className={styles.voters}>
        <span className={styles.votersCount}>{voters}</span> {plural(voters, ["голос", "голоса", "голосов"])}
        {voted && phase === "open" && <span className={styles.votersNote}>переголосовать можно до окончания</span>}
      </p>
      <div className={[styles.actions, styles.single].join(" ")}>
        <ButtonLink
          className={styles.participate}
          to={detailsHref}
          state={detailsState}
          variant={phase === "open" && !voted ? "primary" : "outline"}
          rightIcon={voted && phase === "open" ? <CheckIcon width={16} height={16} /> : <ArrowUpRightIcon />}
          onPointerEnter={() => onDetailsIntent?.(event.id)}
          onFocus={() => onDetailsIntent?.(event.id)}
          aria-label={`${label}: ${event.title}`}
        >
          {label}
        </ButtonLink>
      </div>
    </>
  );
}
