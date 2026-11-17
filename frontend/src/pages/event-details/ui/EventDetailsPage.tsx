import { useParams, useSearchParams } from "react-router-dom";
import { useGetEventQuery } from "@/entities/event";
import { selectSessionUser } from "@/entities/session";
import { ROUTES } from "@/shared/config";
import { useAppSelector } from "@/shared/lib";
import { Button, ButtonLink, Skeleton } from "@/shared/ui";
import { OrganizerEventView } from "./OrganizerEventView";
import { StudentEventView } from "./StudentEventView";
import { ReviewEventView } from "./ReviewEventView";
import styles from "./EventPage.module.css";

/**
 * Событие отдельной страницей - по прямой ссылке, из закладки, из «Моих записей» и «Моих событий».
 * Своё событие организатор видит с панелью управления; ?view=student - как его видят студенты.
 * С доски событие открывается модалкой (EventDetailsModal).
 */
export function EventDetailsPage() {
  const { id = "" } = useParams();
  const [searchParams] = useSearchParams();
  const user = useAppSelector(selectSessionUser);
  const { data: event, isLoading, error, refetch } = useGetEventQuery(id);

  if (isLoading) {
    return (
      <div className={styles.root} aria-busy="true" aria-label="Загружаем мероприятие">
        <Skeleton width={160} height={20} />
        <div className={styles.loading}>
          <Skeleton height={640} radius={16} />
          <Skeleton height={320} radius={16} />
        </div>
      </div>
    );
  }

  if (!event) {
    const notFound = typeof error === "object" && error !== null && "status" in error && error.status === 404;
    return (
      <div className={styles.state}>
        <p>{notFound ? "Мероприятие не найдено - возможно, его сняли с публикации." : "Не удалось загрузить мероприятие."}</p>
        {!notFound && <Button onClick={() => refetch()}>Повторить</Button>}
        <ButtonLink variant="outline" to={ROUTES.events}>
          Ко всем мероприятиям
        </ButtonLink>
      </div>
    );
  }

  const own = Boolean(user?.roles.includes("ORGANIZER") && event.canEdit);
  if (event.canReview) return <ReviewEventView event={event} />;
  return own && searchParams.get("view") !== "student" ? (
    <OrganizerEventView event={event} />
  ) : (
    <StudentEventView
      event={event}
      canGenerateReport={event.status === "COMPLETED" && Boolean(user?.roles.includes("ADMIN"))}
    />
  );
}
