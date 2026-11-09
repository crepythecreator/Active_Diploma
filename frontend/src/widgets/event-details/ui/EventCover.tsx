import { EVENT_FORMAT_LABEL, EVENT_KIND_LABEL, POLL_LABEL, type EventDto } from "@/entities/event";
import { formatDayMonthLong, formatDuration } from "@/shared/lib";
import { CloseIcon, Tag } from "@/shared/ui";
import styles from "./EventCover.module.css";

export interface EventCoverProps {
  event: Pick<EventDto, "coverUrl" | "category" | "kind" | "format" | "startsAt" | "endsAt"> & Partial<Pick<EventDto, "type">>;
  /** Кнопка-крестик в углу; без обработчика не показывается */
  onClose?: () => void;
}

/** Обложка события: фото, категория и «тип (или формат) · длительность», крестик закрытия */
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
          {event.type === "POLL"
            ? `${POLL_LABEL} · до ${formatDayMonthLong(event.endsAt)}`
            : `${event.kind ? EVENT_KIND_LABEL[event.kind] : EVENT_FORMAT_LABEL[event.format]} · ${formatDuration(event.startsAt, event.endsAt)}`}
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
