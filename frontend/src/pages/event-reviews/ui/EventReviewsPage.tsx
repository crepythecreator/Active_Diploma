import { Link } from "react-router-dom";
import { useGetReviewAccessQuery, useGetReviewQueueQuery } from "@/entities/event";
import { ForbiddenPage } from "@/pages/forbidden";
import { eventPath } from "@/shared/config";
import { formatEventDateTime } from "@/shared/lib";
import { Alert, ArrowUpRightIcon, Button, PageTitle, Skeleton } from "@/shared/ui";
import { CategoryOrganizersPanel } from "./CategoryOrganizersPanel";
import styles from "./EventReviewsPage.module.css";

/** Очередь черновиков направлений, за которые отвечает текущий организатор. */
export function EventReviewsPage() {
  const access = useGetReviewAccessQuery();
  const queue = useGetReviewQueueQuery(undefined, {
    skip: !access.data?.canReview,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });

  if (access.isLoading) {
    return <div className={styles.list}><Skeleton height={112} radius={16} /></div>;
  }
  if (access.isError) {
    return <Alert>Не удалось проверить доступ к разделу. <Button variant="text" onClick={() => access.refetch()}>Повторить</Button></Alert>;
  }
  if (!access.data?.canReview) {
    return <ForbiddenPage reason="Раздел доступен только ответственным за направления." />;
  }

  return (
    <div className={styles.page}>
      <PageTitle title="Кабинет ответственного" />

      <div className={styles.columns}>
        <section className={styles.queue} aria-labelledby="review-queue-title">
          <div className={styles.sectionIntro}>
            <h2 id="review-queue-title" className={styles.sectionTitle}>Мероприятия на проверке</h2>
            <p className={styles.note}>Откройте мероприятие, чтобы одобрить публикацию или вернуть черновик на доработку.</p>
          </div>

          {queue.isLoading ? (
            <div className={styles.list}>{[0, 1].map((item) => <Skeleton key={item} height={88} radius={16} />)}</div>
          ) : queue.isError ? (
            <Alert>
              Не удалось загрузить очередь. <Button variant="text" onClick={() => queue.refetch()}>Повторить</Button>
            </Alert>
          ) : !queue.data?.length ? (
            <p className={styles.empty}>Сейчас мероприятий на проверке нет.</p>
          ) : (
            <ul className={styles.list}>
              {queue.data.map((event) => (
                <li key={event.id}>
                  <Link to={eventPath(event.id)} className={styles.card}>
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
        </section>

        <CategoryOrganizersPanel categories={access.data.categories} />
      </div>
    </div>
  );
}
