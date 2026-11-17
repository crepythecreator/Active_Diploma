import { formatDayMonthLong } from "@/shared/lib";
import { Alert, Button, CheckIcon, Input, PlusIcon, Select, Switch, Textarea } from "@/shared/ui";
import { PRIZE_MAX } from "../model/validate";
import { joinLocal, type EventForm } from "../model/form";
import type { EditorStepProps } from "./EditorStepProps";
import styles from "./EditorStep.module.css";

/** В списке «Запись до» пустое значение формы («до начала») - отдельным значением, чтобы не путать с placeholder */
const UNTIL_START = "start";
/** Варианты срока: за столько дней до события, в 23:59 */
const DAYS_BEFORE = [1, 2, 3, 7];

const deadlineLabel = (d: Date) => `${formatDayMonthLong(d)} ${d.getFullYear()} · 23:59`;

/** «До начала · 7 ноября, 15:00», «6 ноября 2026 · 23:59», … - только сроки в будущем */
function deadlineOptions(form: EventForm, now = new Date()) {
  const startsAt = joinLocal(form.startDate, form.startTime);
  if (!startsAt) return [];
  const options = [{ value: UNTIL_START, label: `До начала · ${formatDayMonthLong(startsAt)}, ${form.startTime}` }];
  for (const days of DAYS_BEFORE) {
    const d = new Date(`${form.startDate}T23:59`);
    d.setDate(d.getDate() - days);
    if (d > now) options.push({ value: d.toISOString(), label: deadlineLabel(d) });
  }
  // Сохранённый срок не из списка (например, выбран, когда до события было дальше) - тоже показываем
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
 * Запись автоматическая - подтверждать каждого не нужно, поэтому внизу пояснение.
 */
export function ParticipationStep({ form, errors, setField, lockedAfterApproval = false }: EditorStepProps) {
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
          hint={deadlines.length === 0 ? "Дата - на шаге «Когда и где»" : undefined}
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
            disabled={lockedAfterApproval}
            hint={lockedAfterApproval ? "Зафиксирована после проверки" : undefined}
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
              hint={lockedAfterApproval ? "Зафиксирована после проверки" : undefined}
              disabled={lockedAfterApproval}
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
          hint={lockedAfterApproval ? "Зафиксированы после проверки" : "Начисляются после подтверждения участия организатором"}
          error={errors.points}
          disabled={lockedAfterApproval}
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

      <PrizesFields form={form} errors={errors} setField={setField} />

      <Alert variant="info" icon={<CheckIcon width={16} height={16} />}>
        <strong className={styles.noticeTitle}>Автоматическая запись</strong>
        <span className={styles.noticeText}>Студент сразу попадает в список, пока есть свободные места.</span>
      </Alert>
    </div>
  );
}

/**
 * Призы за места: переключатель «Есть призовые места» (включение - поле за 1 место), дальше по желанию 2 и 3 место.
 * Убрать можно только последнее место - номера мест не перескакивают. Призёров организатор отмечает в итогах.
 */
function PrizesFields({ form, errors, setField }: EditorStepProps) {
  const prizes = form.prizes;
  const setPrize = (index: number, value: string) => setField("prizes", prizes.map((p, i) => (i === index ? value : p)));
  const addPlace = () => {
    setField("prizes", [...prizes, ""]);
    const next = prizes.length;
    requestAnimationFrame(() => document.getElementById(`event-prize-${next}`)?.focus());
  };

  return (
    <div className={styles.group}>
      <Switch
        label="Есть призовые места"
        description="Приз за 1 место, по желанию - за 2 и 3. Призёров отметите в итогах после мероприятия, они попадут в отчёт."
        checked={prizes.length > 0}
        onChange={(on) => {
          if (on) {
            setField("prizes", [""]);
            requestAnimationFrame(() => document.getElementById("event-prize-0")?.focus());
          } else if (!prizes.some((p) => p.trim()) || window.confirm("Убрать все призы?")) {
            setField("prizes", []);
          }
        }}
      />
      {prizes.length > 0 && (
        <ol className={styles.pollOptions} aria-label="Призы">
          {prizes.map((prize, i) => (
            <li key={i} className={styles.pollOption}>
              <Input
                id={`event-prize-${i}`}
                label={`Приз за ${i + 1} место`}
                required
                maxLength={PRIZE_MAX}
                placeholder={["Например, грант 50 000 ₽ на проект", "Например, сертификат в книжный", "Например, мерч университета"][i]}
                error={errors[`prizes.${i}`] ?? (i === 0 ? errors.prizes : undefined)}
                value={prize}
                onChange={(e) => setPrize(i, e.target.value)}
              />
              {i > 0 && i === prizes.length - 1 && (
                <button
                  type="button"
                  className={[styles.pollRemove, styles.prizeRemove].join(" ")}
                  onClick={() => setField("prizes", prizes.slice(0, -1))}
                  aria-label={`Убрать приз за ${i + 1} место`}
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      {prizes.length > 0 && prizes.length < 3 && (
        <Button variant="outline" className={styles.pollAdd} leftIcon={<PlusIcon />} onClick={addPlace}>
          Приз за {prizes.length + 1} место
        </Button>
      )}
    </div>
  );
}
