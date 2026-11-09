import { timeOptions } from "@/shared/lib";
import { DateInput, Select } from "@/shared/ui";
import type { EditorStepProps } from "./EditorStepProps";
import styles from "./EditorStep.module.css";

const TIMES = timeOptions("00:00", "23:45", 15).map((t) => ({ value: t, label: t }));
const asOptions = (extra: string) =>
  extra && !TIMES.some((t) => t.value === extra) ? [...TIMES, { value: extra, label: extra }].sort((a, b) => a.value.localeCompare(b.value)) : TIMES;

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * Шаг «Сроки» голосования: начало и окончание - дата и время (может длиться несколько дней).
 * Начало в прошлом - голосование откроется сразу после публикации; по окончании завершится само.
 */
export function PeriodStep({ form, errors, setField }: EditorStepProps) {
  return (
    <div className={styles.fields}>
      <div className={styles.row}>
        <DateInput
          id="poll-start-date"
          label="Начало"
          required
          error={errors.startsAt && !form.startDate ? errors.startsAt : undefined}
          value={form.startDate}
          onChange={(value) => {
            setField("startDate", value);
            if (!form.startTime) setField("startTime", "10:00");
          }}
        />
        <Select
          id="poll-start-time"
          label="Время начала"
          required
          placeholder="-"
          options={asOptions(form.startTime)}
          error={errors.startsAt && form.startDate ? errors.startsAt : undefined}
          hint="Если время уже наступило - голосование откроется сразу после публикации"
          value={form.startTime}
          onChange={(e) => setField("startTime", e.target.value)}
        />
      </div>
      <div className={styles.row}>
        <DateInput
          id="poll-end-date"
          label="Окончание"
          required
          min={form.startDate || today()}
          error={errors.endsAt && !form.endDate ? errors.endsAt : undefined}
          value={form.endDate}
          onChange={(value) => {
            setField("endDate", value);
            if (!form.endTime) setField("endTime", "18:00");
          }}
        />
        <Select
          id="poll-end-time"
          label="Время окончания"
          required
          placeholder="-"
          options={asOptions(form.endTime)}
          error={errors.endsAt && form.endDate ? errors.endsAt : undefined}
          value={form.endTime}
          onChange={(e) => setField("endTime", e.target.value)}
        />
      </div>
    </div>
  );
}
