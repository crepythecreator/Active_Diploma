import { shiftProgram, useGetMyEventsQuery, type EventFormat } from "@/entities/event";
import { fromMinutes, timeOptions, toMinutes } from "@/shared/lib";
import { ChipGroup, DateInput, Input, Select } from "@/shared/ui";
import { joinLocal } from "../model/form";
import type { EditorStepProps } from "./EditorStepProps";
import styles from "./EditorStep.module.css";

const FORMAT_OPTIONS: { value: EventFormat; label: string }[] = [
  { value: "OFFLINE", label: "Очно" },
  { value: "ONLINE", label: "Онлайн" },
  { value: "HYBRID", label: "Очно и онлайн" },
];

/** Событие по умолчанию — 2 часа; конец не позже 23:55 */
const DEFAULT_DURATION = 120;
const LAST_TIME = toMinutes("23:55");

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const asOptions = (times: string[]) => times.map((t) => ({ value: t, label: t }));

/**
 * Шаг 2 «Когда и где»: дата, начало и окончание (в один день), формат участия, место и как найти,
 * для онлайна — ссылка. Время — выпадающими списками с шагом 15 минут.
 */
export function WhenStep({ form, errors, setField }: EditorStepProps) {
  // Подсказки места — где организатор уже проводил события
  const { data: myEvents = [] } = useGetMyEventsQuery();
  const knownPlaces = [...new Set(myEvents.map((e) => e.location).filter((l): l is string => Boolean(l)))];

  const offline = form.format !== "ONLINE";
  const online = form.format !== "OFFLINE";

  // Новое начало: длительность сохраняется (или 2 часа, если окончания ещё нет)
  // Срок записи после нового начала теряет смысл — возвращаем «до начала»
  const resetLateDeadline = (date: string, time: string) => {
    const startsAt = joinLocal(date, time);
    if (form.registrationDeadline && startsAt && form.registrationDeadline > startsAt) setField("registrationDeadline", "");
  };

  const changeStart = (start: string) => {
    setField("startTime", start);
    resetLateDeadline(form.startDate, start);
    // Программа едет вместе с началом события
    if (start && form.startTime && form.program.length > 0) {
      setField("program", shiftProgram(form.program, toMinutes(start) - toMinutes(form.startTime)));
    }
    if (!start) return;
    const duration =
      form.startTime && form.endTime && form.endTime > form.startTime
        ? toMinutes(form.endTime) - toMinutes(form.startTime)
        : DEFAULT_DURATION;
    setField("endTime", fromMinutes(Math.min(toMinutes(start) + duration, LAST_TIME)));
  };

  const endFrom = form.startTime ? fromMinutes(Math.min(toMinutes(form.startTime) + 15, LAST_TIME)) : "00:15";

  return (
    <div className={styles.fields}>
      <div className={styles.rowWhen}>
        <DateInput
          id="event-date"
          label="Дата события"
          required
          min={today()}
          error={errors.startsAt && !form.startDate ? errors.startsAt : undefined}
          value={form.startDate}
          onChange={(value) => {
            setField("startDate", value);
            resetLateDeadline(value, form.startTime);
          }}
        />
        <Select
          id="event-start"
          label="Начало"
          required
          placeholder="—"
          options={asOptions(timeOptions("06:00", "23:45", 15, form.startTime || undefined))}
          error={errors.startsAt && form.startDate ? errors.startsAt : undefined}
          hint={form.program.length > 0 ? "Расписание сдвинется вместе с началом" : undefined}
          value={form.startTime}
          onChange={(e) => changeStart(e.target.value)}
        />
        <Select
          id="event-end"
          label="Окончание"
          required
          placeholder="—"
          options={asOptions(timeOptions(endFrom, "23:55", 15, form.endTime || undefined))}
          error={errors.endsAt}
          value={form.endTime}
          onChange={(e) => setField("endTime", e.target.value)}
        />
      </div>

      <div className={styles.group}>
        <span className={styles.groupLabel} aria-hidden="true">
          Формат участия
        </span>
        <ChipGroup
          label="Формат участия"
          value={form.format}
          onChange={(value) => setField("format", value)}
          options={FORMAT_OPTIONS}
        />
      </div>

      {offline && (
        <div className={styles.row}>
          <Input
            id="event-location"
            label="Место"
            required
            list="event-known-places"
            placeholder="Корпус, аудитория или площадка"
            error={errors.location}
            value={form.location}
            onChange={(e) => setField("location", e.target.value)}
          />
          <Input
            id="event-location-details"
            label="Как найти"
            placeholder="Этаж, вход, ориентир"
            error={errors.locationDetails}
            value={form.locationDetails}
            onChange={(e) => setField("locationDetails", e.target.value)}
          />
          <datalist id="event-known-places">
            {knownPlaces.map((place) => (
              <option key={place} value={place} />
            ))}
          </datalist>
        </div>
      )}

      {online && (
        <Input
          id="event-online-url"
          label="Ссылка для подключения"
          required
          type="url"
          inputMode="url"
          placeholder="https://…"
          hint="Трансляция или видеовстреча — ссылка откроется участникам после записи"
          error={errors.onlineUrl}
          value={form.onlineUrl}
          onChange={(e) => setField("onlineUrl", e.target.value)}
        />
      )}
    </div>
  );
}
