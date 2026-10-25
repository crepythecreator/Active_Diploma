import { CapacityMeter, type EventDto, type Participation } from "@/entities/event";
import { formatDayMonthTime } from "@/shared/lib";
import { ParticipateButton } from "./ParticipateButton";
import styles from "./RegistrationPanel.module.css";

export interface RegistrationPanelProps {
  event: Pick<EventDto, "registeredCount" | "capacity" | "startsAt">;
  participation: Participation;
  pending?: boolean;
  onParticipate?: () => void;
}

const note = (participation: Participation, startsAt: string): string => {
  switch (participation) {
    case "available":
      return `Запись до ${formatDayMonthTime(startsAt)}. Подтверждение появится в личном кабинете.`;
    case "registered":
      return "Ты в списке участников. Мероприятие уже в личном кабинете.";
    case "attended":
      return "Участие подтверждено организатором, баллы начислены.";
    case "full":
      return "Все места заняты. Загляни позже — кто-то может отменить запись.";
    case "closed":
      return "Запись закрыта: мероприятие уже началось.";
  }
};

/** Блок записи: заполненность, кнопка участия и подсказка по текущему состоянию */
export function RegistrationPanel({ event, participation, pending, onParticipate }: RegistrationPanelProps) {
  return (
    <section className={styles.panel} aria-label="Запись на мероприятие">
      <h3 className={styles.title}>Твоё место в команде</h3>
      <CapacityMeter registered={event.registeredCount} capacity={event.capacity} />
      <ParticipateButton
        className={styles.button}
        participation={participation}
        pending={pending}
        onClick={onParticipate}
      />
      <p className={styles.note}>{note(participation, event.startsAt)}</p>
    </section>
  );
}
