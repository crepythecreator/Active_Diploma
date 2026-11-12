import type { ReactNode } from "react";
import {
  EVENT_FORMAT_LABEL,
  EVENT_KIND_LABEL,
  EventProgram,
  EventTicketCover,
  formatPollWindow,
  POLL_LABEL,
  PrizePlaces,
  type EventDto,
} from "@/entities/event";
import { formatDayMonthTime, formatDuration, formatFullDate, formatTimeRange } from "@/shared/lib";
import { Tag } from "@/shared/ui";
import styles from "./EventArticle.module.css";

export interface EventArticleProps {
  event: EventDto;
  /** Своя программа (у организатора - с перестановкой); по умолчанию - EventProgram */
  program?: ReactNode;
  /** Действия у заголовка «Программа»: «+ Добавить пункт», «Изменить расписание» */
  programActions?: ReactNode;
  /** Заголовок «Программа» и без пунктов - организатору, чтобы было где добавить */
  showEmptyProgram?: boolean;
  className?: string;
}

/** Абзацы разделены пустой строкой */
const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/** Где: место с уточнением или «Онлайн»; ссылка для онлайна - только записавшимся */
function placeOf(event: EventDto): { primary: string; secondary: ReactNode } {
  const registered = event.myRegistrationStatus === "REGISTERED" || event.myRegistrationStatus === "ATTENDED";
  const online =
    event.format === "OFFLINE" ? null
    : registered && event.onlineUrl ? (
      <a href={event.onlineUrl} target="_blank" rel="noreferrer">
        Ссылка для подключения
      </a>
    )
    : event.format === "ONLINE" ? "Ссылка появится после записи"
    : "Можно подключиться онлайн";
  return { primary: event.location ?? "Онлайн", secondary: event.locationDetails ?? online };
}

/**
 * Событие отдельной страницей - одинаково для студента и организатора: обложка, метки, заголовок,
 * когда и где, описание, программа, условия и организатор. Справа на странице - своя колонка у каждого.
 * Раскладка по ширине блока (container event-details, 720px).
 */
export function EventArticle({ event, program, programActions, showEmptyProgram = false, className }: EventArticleProps) {
  const place = placeOf(event);
  const hasProgram = Boolean(event.program?.length);
  const isPoll = event.type === "POLL";

  return (
    <article className={[styles.root, className].filter(Boolean).join(" ")} aria-labelledby="event-article-title">
      <div className={styles.cover}>
        {event.coverUrl ? <img className={styles.image} src={event.coverUrl} alt="" /> : <EventTicketCover event={event} />}
      </div>

      <div className={styles.body}>
        <div className={styles.tags}>
          <Tag>{event.category.name}</Tag>
          <Tag variant="muted">
            {isPoll
              ? POLL_LABEL
              : `${event.kind ? EVENT_KIND_LABEL[event.kind] : EVENT_FORMAT_LABEL[event.format]} · ${formatDuration(event.startsAt, event.endsAt)}`}
          </Tag>
        </div>

        <h1 id="event-article-title" className={styles.title}>
          {event.title}
        </h1>

        {isPoll ? (
          <dl className={styles.facts}>
            <div>
              <dt className={styles.label}>Сроки</dt>
              <dd className={styles.primary}>{formatPollWindow(event)}</dd>
              <dd className={styles.secondary}>
                {formatDayMonthTime(event.startsAt)} – {formatDayMonthTime(event.endsAt)}
              </dd>
            </div>
          </dl>
        ) : (
        <dl className={styles.facts}>
          <div>
            <dt className={styles.label}>Дата и время</dt>
            <dd className={styles.primary}>
              <time dateTime={event.startsAt}>{formatFullDate(event.startsAt)}</time>
            </dd>
            <dd className={styles.secondary}>{formatTimeRange(event.startsAt, event.endsAt)}</dd>
          </div>
          <div>
            <dt className={styles.label}>Место</dt>
            <dd className={styles.primary}>{place.primary}</dd>
            {place.secondary && <dd className={styles.secondary}>{place.secondary}</dd>}
          </div>
        </dl>
        )}

        {event.description && (
        <section className={styles.section}>
          <h2 className={styles.heading}>{event.tagline || (isPoll ? "О голосовании" : "О мероприятии")}</h2>
          {paragraphs(event.description).map((p) => (
            <p key={p} className={styles.text}>
              {p}
            </p>
          ))}
        </section>
        )}

        {!isPoll && (hasProgram || showEmptyProgram) && (
          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.heading}>Программа</h2>
              {programActions && <div className={styles.sectionActions}>{programActions}</div>}
            </div>
            {hasProgram ? (program ?? <EventProgram items={event.program ?? []} />) : (
              <p className={styles.text}>Программы пока нет.</p>
            )}
          </section>
        )}

        {event.prizes.length > 0 && (
          <section className={styles.section}>
            <h2 className={styles.heading}>
              {event.places?.some((p) => p.winners.length > 0) ? "Призёры" : "Призы"}
            </h2>
            <PrizePlaces prizes={event.prizes} places={event.places} />
          </section>
        )}

        {event.requirements && (
          <section className={styles.section}>
            <h2 className={styles.heading}>Что нужно знать</h2>
            {paragraphs(event.requirements).map((p) => (
              <p key={p} className={styles.text}>
                {p}
              </p>
            ))}
          </section>
        )}

        <section className={styles.organizer} aria-label="Организатор">
          <p className={styles.label}>Организатор</p>
          <p className={styles.organizerName}>
            {event.organizer.department || `${event.organizer.firstName} ${event.organizer.lastName}`}
          </p>
          {event.organizer.email && (
            <a className={styles.email} href={`mailto:${event.organizer.email}`}>
              {event.organizer.email}
            </a>
          )}
          <p className={styles.secondary}>
            Ответственный: {event.organizer.firstName} {event.organizer.lastName}
          </p>
        </section>
      </div>
    </article>
  );
}
