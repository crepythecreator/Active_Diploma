import type { HTMLAttributes, Ref } from "react";
import { GripIcon } from "@/shared/ui";
import type { EventProgramItem } from "../../model/types";
import styles from "./EventProgram.module.css";

export interface EventProgramProps {
  items: EventProgramItem[];
  /** Перестановка (страница организатора): пропсы ручки и ref пункта — из useDragReorder */
  handleProps?: (index: number) => HTMLAttributes<HTMLButtonElement>;
  itemRef?: (index: number) => Ref<HTMLLIElement>;
  /** Какой пункт сейчас тянут */
  dragging?: number | null;
}

/**
 * Программа: время слева (на узком — над пунктом), название, пояснение и ведущий; у организатора — ручка справа.
 * Узкая раскладка — по контейнеру event-details (страница и модалка события).
 */
export function EventProgram({ items, handleProps, itemRef, dragging }: EventProgramProps) {
  return (
    <ol className={styles.program}>
      {items.map((item, i) => (
        <li
          key={`${item.start}-${item.title}`}
          ref={itemRef?.(i)}
          className={[styles.item, handleProps && styles.sortable, dragging === i && styles.dragging].filter(Boolean).join(" ")}
        >
          <span className={styles.time}>
            {item.start}–{item.end}
          </span>
          <div>
            <h4 className={styles.title}>{item.title}</h4>
            {item.description && <p className={styles.description}>{item.description}</p>}
            {item.host && <p className={styles.description}>Ведущий: {item.host}</p>}
          </div>
          {handleProps && (
            <button
              type="button"
              className={styles.handle}
              aria-label={`Переместить «${item.title}»: стрелки вверх и вниз`}
              {...handleProps(i)}
            >
              <GripIcon />
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}
