import { useDragReorder } from "@/shared/lib";
import type { ProgramItemForm } from "../model/form";
import type { EventFormErrors } from "../model/validate";
import { ProgramItemCard } from "./ProgramItemCard";
import styles from "./ScheduleStep.module.css";

export interface ProgramListProps {
  items: ProgramItemForm[];
  errors: EventFormErrors;
  editingId: string | null;
  onEdit: (id: string) => void;
  onMove: (from: number, to: number) => void;
}

/** Первая ошибка пункта i из ошибок шага («program.2.start») */
const itemError = (errors: EventFormErrors, index: number) =>
  Object.entries(errors).find(([key]) => key.startsWith(`program.${index}.`))?.[1];

/** «Пункты программы · 3»: карточки пунктов, порядок меняется перетаскиванием за ручку */
export function ProgramList({ items, errors, editingId, onEdit, onMove }: ProgramListProps) {
  const { dragging, handleProps, itemRef } = useDragReorder<HTMLLIElement>({ count: items.length, onMove });

  return (
    <div className={styles.list}>
      <div className={styles.listHead}>
        <span className={styles.listTitle}>Пункты программы · {items.length}</span>
        {items.length > 1 && <span className={styles.listHint}>Порядок можно менять</span>}
      </div>

      {items.length === 0 ? (
        <p className={styles.empty}>Пунктов пока нет. Добавьте первый: время, название и ведущего.</p>
      ) : (
        <ol className={styles.items}>
          {items.map((item, i) => (
            <li key={item.id} ref={itemRef(i)}>
              <ProgramItemCard
                item={item}
                handleProps={handleProps(i)}
                dragging={dragging === i}
                editing={editingId === item.id}
                error={itemError(errors, i)}
                onEdit={() => onEdit(item.id)}
              />
            </li>
          ))}
        </ol>
      )}

      <p className={styles.note}>
        Не нужно расписание? Нажмите «Далее» — добавить его можно позже в кабинете организатора.
      </p>
    </div>
  );
}
