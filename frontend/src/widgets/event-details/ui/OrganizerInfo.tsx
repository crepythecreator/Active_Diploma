import type { EventDto } from "@/entities/event";
import styles from "./OrganizerInfo.module.css";

export interface OrganizerInfoProps {
  organizer: EventDto["organizer"];
}

/** Кто проводит: подразделение (или имя организатора) и почта для связи */
export function OrganizerInfo({ organizer }: OrganizerInfoProps) {
  return (
    <div>
      <p className={styles.label}>Организатор</p>
      <p className={styles.name}>{organizer.department || `${organizer.firstName} ${organizer.lastName}`}</p>
      {organizer.email && (
        <a className={styles.email} href={`mailto:${organizer.email}`}>
          {organizer.email}
        </a>
      )}
    </div>
  );
}
