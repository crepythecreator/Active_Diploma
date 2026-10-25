import type { HTMLAttributes } from "react";
import { Button, GripIcon } from "@/shared/ui";
import type { ProgramItemForm } from "../model/form";
import styles from "./ScheduleStep.module.css";

export interface ProgramItemCardProps {
  item: ProgramItemForm;
  /** Пропсы ручки перетаскивания (useDragReorder) */
  handleProps: HTMLAttributes<HTMLButtonElement>;
  dragging: boolean;
  /** Пункт сейчас открыт в форме справа */
  editing: boolean;
  /** Ошибка проверки шага (например, пункт вышел за время события после его переноса) */
  error?: string;
  onEdit: () => void;
}

/** Пункт программы в списке: ручка, «15:00–15:20», название, ведущий или пояснение, «Изменить» */
export function ProgramItemCard({ item, handleProps, dragging, editing, error, onEdit }: ProgramItemCardProps) {
  const subtitle = item.host ? `Ведущий: ${item.host}` : item.description;
  return (
    <div
      className={[styles.item, dragging && styles.itemDragging, editing && styles.itemEditing, error && styles.itemInvalid]
        .filter(Boolean)
        .join(" ")}
    >
      <button
        type="button"
        className={styles.handle}
        aria-label={`Переместить «${item.title}»: стрелки вверх и вниз`}
        {...handleProps}
      >
        <GripIcon />
      </button>
      <div className={styles.itemBody}>
        <span className={styles.itemTime}>
          {item.start}–{item.end}
        </span>
        <span className={styles.itemTitle}>{item.title}</span>
        {subtitle && <span className={styles.itemSubtitle}>{subtitle}</span>}
        {error && (
          <span className={styles.itemError} role="alert">
            {error}
          </span>
        )}
      </div>
      <Button variant="text" className={styles.itemEdit} onClick={onEdit} disabled={editing} aria-label={`Изменить «${item.title}»`}>
        Изменить
      </Button>
    </div>
  );
}
