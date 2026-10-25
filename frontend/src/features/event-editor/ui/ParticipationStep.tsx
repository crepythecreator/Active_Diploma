import { formatDayMonthLong } from "@/shared/lib";
import { Alert, CheckIcon, Input, Select, Textarea } from "@/shared/ui";
import { joinLocal, type EventForm } from "../model/form";
import type { EditorStepProps } from "./EditorStepProps";
import styles from "./EditorStep.module.css";

/** В списке «Запись до» пустое значение формы («до начала») — отдельным значением, чтобы не путать с placeholder */
const UNTIL_START = "start";
/** Варианты срока: за столько дней до события, в 23:59 */
const DAYS_BEFORE = [1, 2, 3, 7];

const deadlineLabel = (d: Date) => `${formatDayMonthLong(d)} ${d.getFullYear()} · 23:59`;

/** «До начала · 7 ноября, 15:00», «6 ноября 2026 · 23:59», … — только сроки в будущем */
function deadlineOptions(form: EventForm, now = new Date()) {
  const startsAt = joinLocal(form.startDate, form.startTime);
  if (!startsAt) return [];
  const options = [{ value: UNTIL_START, label: `До начала · ${formatDayMonthLong(startsAt)}, ${form.startTime}` }];
  for (const days of DAYS_BEFORE) {
    const d = new Date(`${form.startDate}T23:59`);
    d.setDate(d.getDate() - days);
    if (d > now) options.push({ value: d.toISOString(), label: deadlineLabel(d) });
  }
  // Сохранённый срок не из списка (например, выбран, когда до события было дальше) — тоже показываем
  if (form.registrationDeadline && !options.some((o) => o.value === form.registrationDeadline)) {
    const d = new Date(form.registrationDeadline);
    options.push({ value: form.registrationDeadline, label: `${formatDayMonthLong(d)} ${d.getFullYear()} · ${d.toTimeString().slice(0, 5)}` });
  }
  return options;
}

/** Только цифры: в числовых полях без стрелок type="number" и без «e» */
const digits = (value: string) => value.replace(/\D/g, "");

/**
 * Шаг 4 «Участие»: вместимость, срок записи, стоимость, баллы актива и условия участия.
 * Запись автоматическая — подтверждать каждого не нужно, поэтому внизу пояснение.
 */
export function ParticipationStep({ form, errors, setField }: EditorStepProps) {
  const deadlines = deadlineOptions(form);

  return (
    <div className={styles.fields}>
      <div className={styles.row}>
        <Input
          id="event-capacity"
          label="Вместимость"
          required
          inputMode="numeric"
          placeholder="Например, 40"
          hint="Количество мест для регистрации"
          error={errors.capacity}
          value={form.capacity}
          onChange={(e) => setField("capacity", digits(e.target.value))}
        />
        <Select
          id="event-deadline"
          label="Запись до"
          required
          disabled={deadlines.length === 0}
          placeholder={deadlines.length === 0 ? "Сначала укажите дату события" : undefined}
          hint={deadlines.length === 0 ? "Дата — на шаге «Когда и где»" : undefined}
          options={deadlines}
          error={errors.registrationDeadline}
          value={deadlines.length === 0 ? "" : form.registrationDeadline || UNTIL_START}
          onChange={(e) => setField("registrationDeadline", e.target.value === UNTIL_START ? "" : e.target.value)}
        />
      </div>

      <div className={styles.row}>
        <div className={styles.stack}>
          <Select
            id="event-paid"
            label="Стоимость участия"
            required
            options={[
              { value: "free", label: "Бесплатно" },
              { value: "paid", label: "Платно" },
            ]}
            value={form.paid ? "paid" : "free"}
            onChange={(e) => setField("paid", e.target.value === "paid")}
          />
          {form.paid && (
            <Input
              id="event-price"
              label="Стоимость, ₽"
              required
              inputMode="numeric"
              placeholder="Например, 500"
              error={errors.price}
              value={form.price}
              onChange={(e) => setField("price", digits(e.target.value))}
            />
          )}
        </div>
        <Input
          id="event-points"
          label="Баллы актива"
          inputMode="numeric"
          placeholder="0"
          hint="Начисляются после подтверждения участия организатором"
          error={errors.points}
          value={form.points}
          onChange={(e) => setField("points", digits(e.target.value))}
        />
      </div>

      <Textarea
        id="event-requirements"
        label="Условия участия"
        required
        rows={3}
        placeholder="Для кого событие, что взять с собой, нужен ли опыт"
        error={errors.requirements}
        value={form.requirements}
        onChange={(e) => setField("requirements", e.target.value)}
      />

      <Alert variant="info" icon={<CheckIcon width={16} height={16} />}>
        <strong className={styles.noticeTitle}>Автоматическая запись</strong>
        <span className={styles.noticeText}>Студент сразу попадает в список, пока есть свободные места.</span>
      </Alert>
    </div>
  );
}
