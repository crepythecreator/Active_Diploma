import { CapacityMeter, formatPrice, registrationClosesAt, type EventDto, type Participation } from "@/entities/event";
import { formatDayMonthTime } from "@/shared/lib";
import { Alert } from "@/shared/ui";
import { ParticipateButton } from "./ParticipateButton";
import styles from "./RegistrationPanel.module.css";

export interface RegistrationPanelProps {
  event: Pick<EventDto, "registeredCount" | "capacity" | "startsAt" | "registrationDeadline" | "price">;
  participation: Participation;
  pending?: boolean;
  onParticipate?: () => void;
  /** Отменить запись; кнопка видна, пока студент записан и мероприятие не началось */
  onCancel?: () => void;
  cancelling?: boolean;
  /** Ошибка записи или отмены */
  error?: string;
  className?: string;
}

const note = (participation: Participation, event: RegistrationPanelProps["event"]): string => {
  switch (participation) {
    case "available":
      return `Запись до ${formatDayMonthTime(registrationClosesAt(event))}. Подтверждение появится в личном кабинете.`;
    case "registered":
      return "Ты в списке участников. Планы изменились - отмени запись, чтобы место досталось другому.";
    case "attended":
      return "Участие подтверждено организатором, баллы начислены.";
    case "missed":
      return "Организатор отметил, что тебя не было на мероприятии, - баллы не начислены. Ошибка? Напиши организатору.";
    case "full":
      return "Все места заняты. Загляни позже - кто-то может отменить запись.";
    case "closed":
      return new Date(event.startsAt) <= new Date()
        ? "Запись закрыта: мероприятие уже началось."
        : `Запись закрыта: она шла до ${formatDayMonthTime(registrationClosesAt(event))}.`;
  }
};

/** Блок записи: заполненность, кнопка участия и подсказка по текущему состоянию */
export function RegistrationPanel({
  event,
  participation,
  pending,
  onParticipate,
  onCancel,
  cancelling = false,
  error,
  className,
}: RegistrationPanelProps) {
  // Отменить можно только до начала: после старта участие уже не «записан», а «запись закрыта»
  const canCancel = participation === "registered" && new Date(event.startsAt) > new Date() && onCancel;
  return (
    <section className={[styles.panel, className].filter(Boolean).join(" ")} aria-label="Запись на мероприятие">
      <h3 className={styles.title}>Твоё место в команде</h3>
      <CapacityMeter registered={event.registeredCount} capacity={event.capacity} />
      <p className={styles.price}>
        Участие: <strong>{formatPrice(event.price).toLowerCase()}</strong>
      </p>
      <ParticipateButton
        className={styles.button}
        participation={participation}
        pending={pending}
        onClick={onParticipate}
      />
      {canCancel && (
        <button type="button" className={styles.cancel} onClick={onCancel} disabled={cancelling}>
          {cancelling ? "Отменяем…" : "Отменить запись"}
        </button>
      )}
      {/* «Мест нет» / «Запись закрыта» уже видны на кнопке и в подсказке - ошибку не дублируем */}
      {error && participation !== "full" && participation !== "closed" && <Alert className={styles.error}>{error}</Alert>}
      <p className={styles.note}>{note(participation, event)}</p>
    </section>
  );
}
