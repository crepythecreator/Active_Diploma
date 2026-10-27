import { ArrowUpRightIcon } from "@/shared/ui";
import { EVENT_FORMAT_LABEL, EVENT_KIND_LABEL } from "../../model/participation";
import type { EventDto } from "../../model/types";
import styles from "./EventTicketCover.module.css";

export interface EventTicketCoverProps {
  event: Pick<EventDto, "title" | "kind" | "format" | "coverUrl"> & { startsAt: string | null; endsAt: string | null };
  className?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/**
 * Обложка-«билет»: сверху своя картинка или синий фон с названием, снизу по линии отрыва - тип и время.
 * Без загруженной обложки событие выглядит так и в каталоге. Размеры текста - от ширины самого блока.
 */
export function EventTicketCover({ event, className }: EventTicketCoverProps) {
  const start = event.startsAt ? new Date(event.startsAt) : null;
  const end = event.endsAt ? new Date(event.endsAt) : null;
  const label = event.kind ? EVENT_KIND_LABEL[event.kind] : EVENT_FORMAT_LABEL[event.format];

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")}>
      <div className={styles.ticket}>
        <div className={styles.top}>
          {event.coverUrl ? (
            <img className={styles.image} src={event.coverUrl} alt="" />
          ) : (
            <>
              <div className={styles.head}>
                <span>Актив / Университет</span>
                {start && (
                  <time dateTime={event.startsAt ?? undefined}>
                    {pad(start.getDate())} / {pad(start.getMonth() + 1)} / {String(start.getFullYear()).slice(2)}
                  </time>
                )}
              </div>
              <p className={styles.title}>
                {event.title || "Название события"}
                <ArrowUpRightIcon className={styles.arrow} />
              </p>
            </>
          )}
        </div>
        <div className={styles.bottom}>
          <span className={styles.kind}>{label}</span>
          {start && end && (
            <span>
              {hhmm(start)}–{hhmm(end)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
