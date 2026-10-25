import { EVENT_FORMAT_LABEL, type EventDto } from "@/entities/event";
import { formatDuration } from "@/shared/lib";
import { CloseIcon, Tag } from "@/shared/ui";
import styles from "./EventCover.module.css";

export interface EventCoverProps {
  event: Pick<EventDto, "coverUrl" | "category" | "format" | "startsAt" | "endsAt">;
  /** Кнопка-крестик в углу; без обработчика не показывается */
  onClose?: () => void;
}

/** Обложка события: фото, категория и «формат · длительность», крестик закрытия */
export function EventCover({ event, onClose }: EventCoverProps) {
  return (
    <div className={styles.cover}>
      {event.coverUrl ? (
        <img
          className={styles.image}
          src={event.coverUrl}
          alt=""
          onLoad={(e) => e.currentTarget.classList.add(styles.loaded)}
        />
      ) : <div className={styles.image} />}
      <div className={styles.tags}>
        <Tag>{event.category.name}</Tag>
        <Tag variant="light">
          {EVENT_FORMAT_LABEL[event.format]} · {formatDuration(event.startsAt, event.endsAt)}
        </Tag>
      </div>
      {onClose && (
        <button type="button" className={styles.close} onClick={onClose} aria-label="Закрыть">
          <CloseIcon />
        </button>
      )}
    </div>
  );
}
