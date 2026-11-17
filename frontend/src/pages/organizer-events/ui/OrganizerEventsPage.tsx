import { Link, useLocation } from "react-router-dom";
import { POLL_LABEL, useGetMyEventsQuery, type EventStatus, type OrganizerEventDto } from "@/entities/event";
import { eventEditPath, eventPath, ROUTES } from "@/shared/config";
import { formatDayMonthTime, formatEventDateTime, formatRelative, plural } from "@/shared/lib";
import { Alert, ArrowUpRightIcon, ButtonLink, PageTitle, Skeleton } from "@/shared/ui";
import styles from "./OrganizerEventsPage.module.css";

const STATUS_LABEL: Record<EventStatus, string> = { DRAFT: "Черновик", ACTIVE: "Опубликовано", COMPLETED: "Завершено" };

/** Куда ведёт строка: черновик - в редактор, опубликованное и завершённое - на страницу управления событием */
const hrefOf = (e: OrganizerEventDto) => (e.status === "DRAFT" ? eventEditPath(e.id) : eventPath(e.id));

/** Даты, у голосования - сроки и голоса: «до 9 ноября, 18:00 · 12 голосов» */
function metaOf(e: OrganizerEventDto): string {
  if (!e.startsAt || !e.endsAt) return "Дата не указана";
  if (e.type !== "POLL") return formatEventDateTime(e.startsAt, e.endsAt);
  const voters = e.poll?.votersCount ?? 0;
  const window = e.status === "COMPLETED" ? `завершено ${formatDayMonthTime(e.endsAt)}` : `до ${formatDayMonthTime(e.endsAt)}`;
  return e.status === "DRAFT" ? window : `${window} · ${voters} ${plural(voters, ["голос", "голоса", "голосов"])}`;
}

/**
 * «Мои события» организатора - пока простой список (черновики, опубликованные, завершённые)
 * со входом в редактор; полноценная страница - по макету.
 */
export function OrganizerEventsPage() {
  const { data: events = [], isLoading, isError, refetch } = useGetMyEventsQuery();
  const location = useLocation();
  const submittedForReview = (location.state as { reviewSubmittedId?: string } | null)?.reviewSubmittedId;
  const published = (location.state as { publishedId?: string } | null)?.publishedId;

  return (
    <div className={styles.page}>
      <PageTitle
        eyebrow="Кабинет организатора"
        title="Мои события"
        description="Черновики видите только вы, опубликованные - все студенты на доске."
        actions={
          <div className={styles.actions}>
            <ButtonLink to={ROUTES.organizerReviews} variant="outline">
              Проверка мероприятий
            </ButtonLink>
            <ButtonLink to={`${ROUTES.eventNew}?type=poll`} variant="outline">
              Создать голосование
            </ButtonLink>
            <ButtonLink to={ROUTES.eventNew}>Создать событие</ButtonLink>
          </div>
        }
      />

      {submittedForReview && <Alert variant="info">Отправлено ответственному. После одобрения вернитесь в редактор и опубликуйте мероприятие.</Alert>}
      {published && <Alert variant="info">Мероприятие опубликовано и появилось в каталоге.</Alert>}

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
                  <span className={styles.badges}>
                    {e.type === "POLL" && <span className={styles.kind}>{POLL_LABEL}</span>}
                    {!e.isOwner && <span className={styles.shared}>Совместное</span>}
                    {e.status === "DRAFT" && e.reviewStatus === "PENDING" ? (
                      <span className={[styles.status, styles.reviewPending].join(" ")}>На проверке</span>
                    ) : e.status === "DRAFT" && e.reviewStatus === "APPROVED" ? (
                      <span className={[styles.status, styles.reviewApproved].join(" ")}>Проверено</span>
                    ) : e.status === "DRAFT" && e.reviewStatus === "REJECTED" ? (
                      <span className={[styles.status, styles.reviewRejected].join(" ")}>Отклонено</span>
                    ) : (
                      <span className={[styles.status, styles[e.status]].join(" ")}>{STATUS_LABEL[e.status]}</span>
                    )}
                  </span>
                  <span className={styles.updated}>Изменено {formatRelative(e.updatedAt)}</span>
                </span>
                <span className={styles.title}>{e.title}</span>
                <span className={styles.meta}>
                  {e.category.name} · {metaOf(e)}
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
