import type { EventProgramItem } from "@/entities/event";
import styles from "./EventProgram.module.css";

export interface EventProgramProps {
  items: EventProgramItem[];
}

/** Программа: время слева (на узком — над пунктом), название и пояснение */
export function EventProgram({ items }: EventProgramProps) {
  return (
    <ol className={styles.program}>
      {items.map((item) => (
        <li key={`${item.start}-${item.title}`} className={styles.item}>
          <span className={styles.time}>
            {item.start}–{item.end}
          </span>
          <div>
            <h4 className={styles.title}>{item.title}</h4>
            {item.description && <p className={styles.description}>{item.description}</p>}
            {item.host && <p className={styles.description}>Ведущий: {item.host}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
