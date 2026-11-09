import { skipToken } from "@reduxjs/toolkit/query";
import { useParams, useSearchParams } from "react-router-dom";
import { useGetEditableEventQuery } from "@/entities/event";
import { EventEditor } from "@/widgets/event-editor";
import { ROUTES } from "@/shared/config";
import { ButtonLink, Skeleton } from "@/shared/ui";
import styles from "./EventEditorPage.module.css";

/**
 * /organizer/events/new - новое мероприятие, /organizer/events/:id/edit - черновик или опубликованное.
 * Обе ведут сюда же: после первого сохранения адрес меняется, а редактор с введёнными данными остаётся.
 */
export function EventEditorPage() {
  const { id } = useParams();
  // Новое: ?type=poll - голосование
  const [params] = useSearchParams();
  const { data: event, isLoading, isError } = useGetEditableEventQuery(id ?? skipToken);

  if (id && isLoading) {
    return (
      <div className={styles.loading} aria-busy="true" aria-label="Загружаем мероприятие">
        <Skeleton width={120} height={20} />
        <Skeleton width="50%" height={44} />
        <Skeleton height={420} radius={16} />
      </div>
    );
  }

  if (id && (isError || !event)) {
    return <Message text="Мероприятие не найдено - возможно, его удалили." />;
  }
  if (event?.status === "COMPLETED") {
    return <Message text="Мероприятие уже завершилось - изменить его нельзя." />;
  }

  return <EventEditor event={event} type={params.get("type") === "poll" ? "POLL" : "EVENT"} />;
}

function Message({ text }: { text: string }) {
  return (
    <div className={styles.message}>
      <p>{text}</p>
      <ButtonLink variant="outline" to={ROUTES.organizerEvents}>
        К моим событиям
      </ButtonLink>
    </div>
  );
}
