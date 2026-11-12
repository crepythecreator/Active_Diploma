import { formatDayMonth, plural } from "@/shared/lib";
import { StatusLabel, TrophyIcon, type StatusKind } from "@/shared/ui";
import type { ParticipationItem, RegistrationStatus } from "../../model/types";
import styles from "./ParticipationRow.module.css";

// ATTENDED - посещение подтверждено организатором; REGISTERED - ждёт отметки;
// MISSED (организатор отметил отсутствие) и CANCELED - участие не подтверждено
const STATUS: Record<RegistrationStatus, StatusKind> = {
  ATTENDED: "confirmed",
  REGISTERED: "pending",
  MISSED: "rejected",
  CANCELED: "rejected",
};

export interface ParticipationRowProps {
  item: ParticipationItem;
}

/**
 * Строка истории участия. Раскладка зависит от ширины самой строки (container query):
 * широкая - колонки «дата | мероприятие | участие», узкая - карточка как на телефоне.
 */
export function ParticipationRow({ item }: ParticipationRowProps) {
  const meta = [item.role, item.place].filter(Boolean).join(" · ");
  const showPoints = item.status === "ATTENDED" && item.points > 0;

  return (
    <div className={styles.row}>
      <div className={styles.grid}>
        <time className={styles.date} dateTime={item.date}>
          {formatDayMonth(item.date)}
        </time>

        <div className={styles.main}>
          <div className={styles.title}>{item.title}</div>
          {meta && <div className={styles.meta}>{meta}</div>}
          {item.award && (
            <div className={[styles.award, styles[`place${item.award.place}`]].join(" ")}>
              <TrophyIcon width={14} height={14} aria-hidden="true" />
              {item.award.place} место
              {item.award.prize && <span className={styles.prize}> · {item.award.prize}</span>}
            </div>
          )}
        </div>

        <StatusLabel className={styles.status} status={STATUS[item.status]} />

        {showPoints && (
          <span className={styles.points}>
            +{item.points} {plural(item.points, ["балл", "балла", "баллов"])}
          </span>
        )}
      </div>
    </div>
  );
}
