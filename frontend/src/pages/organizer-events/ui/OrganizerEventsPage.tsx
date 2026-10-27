import { Link, useLocation } from "react-router-dom";
import { useGetMyEventsQuery, type EventStatus, type OrganizerEventDto } from "@/entities/event";
import { eventEditPath, eventPath, ROUTES } from "@/shared/config";
import { formatEventDateTime, formatRelative } from "@/shared/lib";
import { Alert, ArrowUpRightIcon, ButtonLink, PageTitle, Skeleton } from "@/shared/ui";
import styles from "./OrganizerEventsPage.module.css";

const STATUS_LABEL: Record<EventStatus, string> = { DRAFT: "Черновик", ACTIVE: "Опубликовано", COMPLETED: "Завершено" };

/** Куда ведёт строка: черновик - в редактор, опубликованное и завершённое - на страницу управления событием */
const hrefOf = (e: OrganizerEventDto) => (e.status === "DRAFT" ? eventEditPath(e.id) : eventPath(e.id));

/**
 * «Мои события» организатора - пока простой список (черновики, опубликованные, завершённые)
 * со входом в редактор; полноценная страница - по макету.
 */
export function OrganizerEventsPage() {
  const { data: events = [], isLoading, isError, refetch } = useGetMyEventsQuery();
  const location = useLocation();
  const justPublished = (location.state as { publishedId?: string } | null)?.publishedId;

  return (
    <div className={styles.page}>
      <PageTitle
        eyebrow="Кабинет организатора"
        title="Мои события"
        description="Черновики видите только вы, опубликованные - все студенты на доске."
        actions={<ButtonLink to={ROUTES.eventNew}>Создать событие</ButtonLink>}
      />

      {justPublished && <Alert variant="info">Событие опубликовано - оно уже на доске мероприятий.</Alert>}

      {isLoading ? (
        <div className={styles.list} aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={76} radius={16} />
          ))}
        </div>
      ) : isError ? (
        <Alert>
          Не удалось загрузить мероприятия.{" "}
          <button type="button" className={styles.retry} onClick={() => refetch()}>
            Повторить
          </button>
        </Alert>
      ) : events.length === 0 ? (
        <p className={styles.empty}>Событий пока нет - создайте первое.</p>
      ) : (
        <ul className={styles.list}>
          {events.map((e) => (
            <li key={e.id}>
              {/* Вся карточка - ссылка: на телефоне попасть в заголовок трудно */}
              <Link to={hrefOf(e)} className={styles.row}>
                <span className={styles.top}>
                  <span className={[styles.status, styles[e.status]].join(" ")}>{STATUS_LABEL[e.status]}</span>
                  <span className={styles.updated}>Изменено {formatRelative(e.updatedAt)}</span>
                </span>
                <span className={styles.title}>{e.title}</span>
                <span className={styles.meta}>
                  {e.category.name} ·{" "}
                  {e.startsAt && e.endsAt ? formatEventDateTime(e.startsAt, e.endsAt) : "Дата не указана"}
                </span>
                <ArrowUpRightIcon className={styles.arrow} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
