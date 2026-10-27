import { useEffect, useRef, useState } from "react";
import { EventProgram, reorderProgram, useUpdateEventMutation, type EventDto, type EventProgramItem } from "@/entities/event";
import { useDragReorder } from "@/shared/lib";
import { Alert } from "@/shared/ui";

export interface EditableProgramProps {
  event: Pick<EventDto, "id" | "program">;
}

/** Пауза после последней перестановки перед сохранением - не шлём запрос на каждый шаг перетаскивания */
const SAVE_DELAY_MS = 700;

/**
 * Программа на странице организатора: порядок меняется перетаскиванием, время пересчитывается
 * (длительность едет с пунктом), сохраняется само - записавшимся уходит уведомление об изменении программы
 */
export function EditableProgram({ event }: EditableProgramProps) {
  const [items, setItems] = useState<EventProgramItem[]>(event.program ?? []);
  const [update, { isError }] = useUpdateEventMutation();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Пришли новые данные с сервера (после сохранения или правки в редакторе)
  useEffect(() => setItems(event.program ?? []), [event.program]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onMove = (from: number, to: number) => {
    const next = reorderProgram(items, from, to);
    setItems(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void update({ id: event.id, program: next }), SAVE_DELAY_MS);
  };

  const { dragging, handleProps, itemRef } = useDragReorder<HTMLLIElement>({ count: items.length, onMove });

  return (
    <>
      <EventProgram items={items} handleProps={handleProps} itemRef={itemRef} dragging={dragging} />
      {isError && <Alert>Не удалось сохранить порядок программы. Обновите страницу и попробуйте ещё раз.</Alert>}
    </>
  );
}
