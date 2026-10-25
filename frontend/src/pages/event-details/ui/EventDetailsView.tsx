import { useGetEventQuery } from "@/entities/event";
import { useEventRegistration } from "@/features/event-register";
import { EventDetails } from "@/widgets/event-details";
import { Button } from "@/shared/ui";
import styles from "./EventDetailsView.module.css";

export interface EventDetailsViewProps {
  eventId: string;
  onClose: () => void;
  /** Подпись кнопки возврата, если событие не загрузилось */
  closeLabel: string;
}

/** Загрузка события и запись на него — общее для модалки и страницы */
export function EventDetailsView({ eventId, onClose, closeLabel }: EventDetailsViewProps) {
  const { data: event, isLoading, isError, error, refetch } = useGetEventQuery(eventId);
  const { register, pendingEventId } = useEventRegistration();

  if (event) {
    return (
      <EventDetails
        event={event}
        onClose={onClose}
        onParticipate={register}
        participating={pendingEventId === event.id}
      />
    );
  }

  const notFound = isError && "status" in error && error.status === 404;
  return (
    <div className={styles.state} aria-busy={isLoading}>
      {isLoading ? (
        <p>Загружаем мероприятие…</p>
      ) : (
        <>
          <p>{notFound ? "Мероприятие не найдено — возможно, его сняли с публикации." : "Не удалось загрузить мероприятие."}</p>
          <div className={styles.actions}>
            {!notFound && <Button onClick={() => refetch()}>Повторить</Button>}
            <Button variant="outline" onClick={onClose}>
              {closeLabel}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
