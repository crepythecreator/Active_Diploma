import { useGetEventQuery } from "@/entities/event";
import { useCancelRegistration } from "@/features/event-cancel-registration";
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
  const registration = useEventRegistration();
  const cancellation = useCancelRegistration();

  if (event) {
    // Показываем ошибку последнего действия с этим мероприятием
    const error =
      (registration.errorEventId === event.id && registration.errorMessage) ||
      (cancellation.errorEventId === event.id && cancellation.errorMessage) ||
      undefined;
    return (
      <EventDetails
        event={event}
        onClose={onClose}
        onParticipate={(id) => {
          cancellation.resetError();
          registration.register(id);
        }}
        participating={registration.pendingEventId === event.id}
        onCancel={(id) => {
          registration.resetError();
          cancellation.cancel(id);
        }}
        cancelling={cancellation.pendingEventId === event.id}
        error={error}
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
