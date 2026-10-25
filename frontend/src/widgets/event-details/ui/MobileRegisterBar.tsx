import { formatPrice, formatSeatsLeft, type EventDto, type Participation } from "@/entities/event";
import { ParticipateButton } from "./ParticipateButton";
import styles from "./MobileRegisterBar.module.css";

export interface MobileRegisterBarProps {
  event: Pick<EventDto, "registeredCount" | "capacity" | "price">;
  participation: Participation;
  pending?: boolean;
  onParticipate?: () => void;
}

/** Нижняя панель записи на узком экране: прилипает к низу, пока открыто событие */
export function MobileRegisterBar({ event, participation, pending, onParticipate }: MobileRegisterBarProps) {
  return (
    <div className={styles.bar}>
      <div className={styles.row}>
        <span className={styles.price}>{formatPrice(event.price)}</span>
        <span className={styles.seats}>{formatSeatsLeft(event.registeredCount, event.capacity)}</span>
      </div>
      <ParticipateButton participation={participation} pending={pending} onClick={onParticipate} />
    </div>
  );
}
