import { Link } from "react-router-dom";
import { useGetReviewQueueQuery } from "@/entities/event";
import { eventPath, ROUTES } from "@/shared/config";
import { formatEventDateTime } from "@/shared/lib";
import { Alert, ArrowUpRightIcon, Button, ButtonLink, PageTitle, Skeleton } from "@/shared/ui";
import styles from "./EventReviewsPage.module.css";

/** Очередь черновиков направлений, за которые отвечает текущий организатор. */
export function EventReviewsPage() {
  const queue = useGetReviewQueueQuery();

  return (
    <div className={styles.page}>
      <PageTitle
        eyebrow="Кабинет ответственного"
        title="Проверка мероприятий"
        description="Проверьте содержание. Одобрение фиксирует основные поля, после чего мероприятие публикует его владелец."
        actions={<ButtonLink to={ROUTES.organizerEvents} variant="outline">Мои события</ButtonLink>}
      />

      {queue.isLoading ? (
        <div className={styles.list}>{[0, 1, 2].map((item) => <Skeleton key={item} height={112} radius={16} />)}</div>
      ) : queue.isError ? (
        <Alert>
          Не удалось загрузить очередь. <Button variant="text" onClick={() => queue.refetch()}>Повторить</Button>
        </Alert>
      ) : queue.data?.length === 0 ? (
        <p className={styles.empty}>Сейчас мероприятий на проверке нет.</p>
      ) : (
        <ul className={styles.list}>
          {queue.data?.map((event) => (
            <li key={event.id}>
              <Link to={eventPath(event.id)} className={styles.card}>
                <span className={styles.badge}>На проверке</span>
                <strong className={styles.title}>{event.title}</strong>
                <span className={styles.meta}>
                  {event.category.name} · {event.organizer.lastName} {event.organizer.firstName}
                </span>
                <span className={styles.meta}>
                  {event.startsAt && event.endsAt ? formatEventDateTime(event.startsAt, event.endsAt) : "Дата не указана"}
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
