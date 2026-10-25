import { useState } from "react";
import { fromMinutes, timeOptions, toMinutes } from "@/shared/lib";
import { Button, Input, PlusIcon, Select } from "@/shared/ui";
import type { EventWindow, ProgramItemForm } from "../model/form";
import { PROGRAM_TITLE_MAX, validateProgramItem } from "../model/validate";
import styles from "./ScheduleStep.module.css";

export interface ProgramItemDraft {
  start: string;
  end: string;
  title: string;
  host: string;
}

export interface ProgramItemEditorProps {
  /** Номер пункта в заголовке: «Новый пункт · 4» */
  number: number;
  /** Редактируемый пункт; нет — добавляем новый */
  item?: ProgramItemForm;
  /** Начальные значения нового пункта (время продолжает предыдущий пункт) */
  defaults: ProgramItemDraft;
  window: EventWindow | null;
  onSubmit: (draft: ProgramItemDraft) => void;
  /** Отмена правки (у нового пункта «Отмена» просто очищает поля) */
  onCancel: () => void;
  onRemove?: () => void;
}

const asOptions = (times: string[]) => times.map((t) => ({ value: t, label: t }));

/**
 * Форма пункта программы: начало и окончание (в пределах времени события, шаг 5 минут), название и ведущий.
 * Это не <form>: она внутри формы шага, поэтому Enter в поле добавляет пункт сам, а не отправляет шаг.
 */
export function ProgramItemEditor({ number, item, defaults, window, onSubmit, onCancel, onRemove }: ProgramItemEditorProps) {
  const initial = item ? { start: item.start, end: item.end, title: item.title, host: item.host ?? "" } : defaults;
  const [draft, setDraft] = useState<ProgramItemDraft>(initial);
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateProgramItem(draft, window) : {};

  const set = (key: keyof ProgramItemDraft, value: string) => setDraft((d) => ({ ...d, [key]: value }));

  const from = window?.start ?? "00:00";
  const to = window?.end ?? "23:55";
  const endFrom = draft.start ? fromMinutes(toMinutes(draft.start) + 5) : from;

  const submit = () => {
    setSubmitted(true);
    if (Object.keys(validateProgramItem(draft, window)).length > 0) return;
    onSubmit({ ...draft, title: draft.title.trim(), host: draft.host.trim() });
  };

  const cancel = () => {
    if (item) return onCancel();
    setDraft(defaults);
    setSubmitted(false);
  };

  return (
    <div
      className={styles.editor}
      role="group"
      aria-labelledby="program-item-editor-title"
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
          e.preventDefault();
          submit();
        }
      }}
    >
      <div className={styles.editorHead}>
        <span id="program-item-editor-title" className={styles.editorTitle}>
          {item ? `Пункт ${number} · изменение` : `Новый пункт · ${number}`}
        </span>
        <button type="button" className={styles.editorCancel} onClick={cancel}>
          Отмена
        </button>
      </div>

      <div className={styles.editorTimes}>
        <Select
          id="program-start"
          label="Начало"
          required
          placeholder="—"
          options={asOptions(timeOptions(from, to, 5, draft.start || undefined))}
          error={errors.start}
          value={draft.start}
          onChange={(e) => {
            const start = e.target.value;
            set("start", start);
            // Окончание раньше нового начала — сдвигаем на 20 минут вперёд, в пределах события
            if (start && (!draft.end || draft.end <= start)) {
              set("end", fromMinutes(Math.min(toMinutes(start) + 20, toMinutes(to))));
            }
          }}
        />
        <Select
          id="program-end"
          label="Окончание"
          required
          placeholder="—"
          options={asOptions(timeOptions(endFrom, to, 5, draft.end || undefined))}
          error={errors.end}
          value={draft.end}
          onChange={(e) => set("end", e.target.value)}
        />
      </div>

      <Input
        id="program-title"
        label="Название пункта"
        required
        maxLength={PROGRAM_TITLE_MAX}
        placeholder="Например, «Знакомство и разогрев»"
        hint={`Что будет происходить — до ${PROGRAM_TITLE_MAX} символов`}
        error={errors.title}
        value={draft.title}
        onChange={(e) => set("title", e.target.value)}
      />
      <Input
        id="program-host"
        label="Ведущий"
        maxLength={100}
        placeholder="Имя ведущего или команда"
        hint="Необязательно"
        value={draft.host}
        onChange={(e) => set("host", e.target.value)}
      />

      <Button fullWidth leftIcon={item ? undefined : <PlusIcon />} onClick={submit}>
        {item ? "Сохранить пункт" : "Добавить в расписание"}
      </Button>
      {onRemove && (
        <button type="button" className={styles.editorRemove} onClick={onRemove}>
          Удалить пункт
        </button>
      )}
    </div>
  );
}
