import { useState } from "react";
import { reorderProgram } from "@/entities/event";
import { eventWindow, newProgramItemId } from "../model/form";
import type { EditorStepProps } from "./EditorStepProps";
import { EventTimeNotice } from "./EventTimeNotice";
import { ProgramItemEditor, type ProgramItemDraft } from "./ProgramItemEditor";
import { ProgramList } from "./ProgramList";
import styles from "./ScheduleStep.module.css";

/**
 * Шаг 3 «Расписание» (необязательный): время события сверху, слева - пункты программы
 * (порядок перетаскиванием), справа - форма нового пункта или правки выбранного. На узком - одна колонка.
 */
export function ScheduleStep({ form, errors, setField, goToStep }: EditorStepProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const program = form.program;
  const window = eventWindow(form);
  const editingIndex = program.findIndex((i) => i.id === editingId);
  const editing = editingIndex >= 0 ? program[editingIndex] : undefined;

  // Новый пункт продолжает предыдущий и тянется до конца события; время кончилось - начало выбирают сами
  const continued = program.at(-1)?.end ?? window?.start ?? "";
  const defaultStart = window && continued >= window.end ? "" : continued;
  const defaults: ProgramItemDraft = {
    start: defaultStart,
    end: window && window.end > defaultStart ? window.end : "",
    title: "",
    host: "",
  };

  const save = (draft: ProgramItemDraft) => {
    const host = draft.host || null;
    setField(
      "program",
      editing
        ? program.map((i) => (i.id === editing.id ? { ...i, ...draft, host } : i))
        : [...program, { id: newProgramItemId(), ...draft, host, description: null }],
    );
    setEditingId(null);
  };

  const remove = (id: string) => {
    setField("program", program.filter((i) => i.id !== id));
    setEditingId(null);
  };

  // Время пересчитывается: длительность едет с пунктом, расписание начинается там же
  const move = (from: number, to: number) => setField("program", reorderProgram(program, from, to));

  return (
    <div className={styles.step}>
      <EventTimeNotice window={window} onSetTime={goToStep && (() => goToStep(1))} />
      <div className={styles.columns}>
        <ProgramList items={program} errors={errors} editingId={editingId} onEdit={setEditingId} onMove={move} />
        <ProgramItemEditor
          // Новый ключ - свежие поля: после добавления и при переключении на другой пункт
          key={editingId ?? `new-${program.length}`}
          number={editing ? editingIndex + 1 : program.length + 1}
          item={editing}
          defaults={defaults}
          window={window}
          onSubmit={save}
          onCancel={() => setEditingId(null)}
          onRemove={editing && (() => remove(editing.id))}
        />
      </div>
    </div>
  );
}
