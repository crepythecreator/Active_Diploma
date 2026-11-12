import { eventWindow, joinLocal, type EventForm, type EventWindow } from "./form";
import { stepsFor, type EventEditorStepKey } from "./steps";

/** Ошибки по полям; ключи - как в API («startsAt», «program.0.title»), чтобы ошибки сервера ложились туда же */
export type EventFormErrors = Partial<Record<string, string>>;

export const TITLE_MAX = 80;
export const PRIZE_MAX = 200;
export const PROGRAM_TITLE_MAX = 60;
const DESCRIPTION_MIN = 20;

function basics(form: EventForm): EventFormErrors {
  const errors: EventFormErrors = {};
  const title = form.title.trim();
  if (!title) errors.title = "Введите название";
  else if (title.length < 3) errors.title = "Название - от 3 символов";
  else if (title.length > TITLE_MAX) errors.title = `Название - до ${TITLE_MAX} символов`;

  // У голосования пояснение необязательно - хватает вопроса
  const description = form.description.trim();
  if (form.type !== "POLL") {
    if (!description) errors.description = "Добавьте описание";
    else if (description.length < DESCRIPTION_MIN) errors.description = "Хотя бы пару предложений - от 20 символов";
  }

  if (!form.categoryId) errors.categoryId = "Выберите категорию";
  return errors;
}

function when(form: EventForm): EventFormErrors {
  const errors: EventFormErrors = {};
  const startsAt = joinLocal(form.startDate, form.startTime);
  const endsAt = joinLocal(form.endDate || form.startDate, form.endTime);
  if (!startsAt) errors.startsAt = "Укажите дату и время начала";
  else if (new Date(startsAt) <= new Date()) errors.startsAt = "Начало должно быть в будущем";
  if (!form.endTime) errors.endsAt = "Укажите время окончания";
  else if (startsAt && endsAt && endsAt <= startsAt) errors.endsAt = "Окончание должно быть позже начала";

  if (form.format !== "ONLINE" && !form.location.trim()) errors.location = "Укажите место проведения";
  if (form.format !== "OFFLINE") {
    const url = form.onlineUrl.trim();
    if (!url) errors.onlineUrl = "Добавьте ссылку для подключения";
    else if (!/^https?:\/\/\S+\.\S+/.test(url)) errors.onlineUrl = "Ссылка вида https://…";
  }
  return errors;
}

/** Пункт программы (поля start, end, title) - для формы пункта и для проверки всего шага */
export function validateProgramItem(
  item: { start: string; end: string; title: string },
  window: EventWindow | null,
): Partial<Record<"start" | "end" | "title", string>> {
  const errors: Partial<Record<"start" | "end" | "title", string>> = {};
  if (!item.start) errors.start = "Укажите начало";
  if (!item.end) errors.end = "Укажите окончание";
  else if (item.start && item.end <= item.start) errors.end = "Позже начала";
  if (window && item.start && item.end && !errors.end && (item.start < window.start || item.end > window.end)) {
    errors.start = `Вне времени события ${window.start}–${window.end}`;
  }
  const title = item.title.trim();
  if (!title) errors.title = "Назовите пункт";
  else if (title.length > PROGRAM_TITLE_MAX) errors.title = `До ${PROGRAM_TITLE_MAX} символов`;
  return errors;
}

/** Шаг необязательный: пустая программа - можно дальше; добавленные пункты должны быть корректны */
function schedule(form: EventForm): EventFormErrors {
  const errors: EventFormErrors = {};
  const window = eventWindow(form);
  form.program.forEach((item, i) => {
    for (const [field, message] of Object.entries(validateProgramItem(item, window))) {
      errors[`program.${i}.${field}`] = message;
    }
  });
  return errors;
}

const isWhole = (value: string, min: number, max: number) => {
  const n = Number(value);
  return value.trim() !== "" && Number.isInteger(n) && n >= min && n <= max;
};

function participation(form: EventForm): EventFormErrors {
  const errors: EventFormErrors = {};
  if (!form.capacity.trim()) errors.capacity = "Укажите количество мест";
  else if (!isWhole(form.capacity, 1, 100000)) errors.capacity = "Целое число от 1";

  if (form.registrationDeadline) {
    const startsAt = joinLocal(form.startDate, form.startTime);
    if (startsAt && form.registrationDeadline > startsAt) errors.registrationDeadline = "Запись должна закончиться до начала";
    else if (new Date(form.registrationDeadline) <= new Date()) errors.registrationDeadline = "Срок записи уже прошёл";
  }

  if (form.paid && !isWhole(form.price, 1, 100000)) errors.price = "Укажите стоимость в рублях";
  if (form.points.trim() && !isWhole(form.points, 0, 1000)) errors.points = "Целое число от 0 до 1000";
  if (!form.requirements.trim()) errors.requirements = "Опишите условия участия";
  form.prizes.forEach((prize, i) => {
    if (!prize.trim()) errors[`prizes.${i}`] = "Опишите приз или уберите это место";
    else if (prize.trim().length > PRIZE_MAX) errors[`prizes.${i}`] = `До ${PRIZE_MAX} символов`;
  });
  return errors;
}

export const POLL_QUESTION_MAX = 300;
export const POLL_OPTION_MAX = 200;
export const POLL_OPTIONS_MAX = 10;

/** Голосование: вопрос и от двух разных непустых вариантов (как проверяет публикация на сервере) */
function question(form: EventForm): EventFormErrors {
  const errors: EventFormErrors = {};
  const text = form.pollQuestion.trim();
  if (!text) errors["poll.question"] = "Сформулируйте вопрос";
  else if (text.length > POLL_QUESTION_MAX) errors["poll.question"] = `До ${POLL_QUESTION_MAX} символов`;

  const texts = form.pollOptions.map((o) => o.text.trim().toLowerCase());
  if (texts.some((t) => !t)) errors["poll.options"] = "Заполните или удалите пустые варианты";
  else if (texts.length < 2) errors["poll.options"] = "Добавьте хотя бы два варианта";
  else if (new Set(texts).size !== texts.length) errors["poll.options"] = "Варианты повторяются";
  else if (texts.some((t) => t.length > POLL_OPTION_MAX)) errors["poll.options"] = `Вариант - до ${POLL_OPTION_MAX} символов`;
  return errors;
}

/** Сроки голосования: начало и окончание с датой и временем; окончание - позже начала и в будущем */
function period(form: EventForm): EventFormErrors {
  const errors: EventFormErrors = {};
  const startsAt = joinLocal(form.startDate, form.startTime);
  const endsAt = joinLocal(form.endDate, form.endTime);
  if (!startsAt) errors.startsAt = "Укажите дату и время начала";
  if (!endsAt) errors.endsAt = "Укажите дату и время окончания";
  else if (startsAt && endsAt <= startsAt) errors.endsAt = "Окончание должно быть позже начала";
  else if (new Date(endsAt) <= new Date()) errors.endsAt = "Окончание должно быть в будущем";
  return errors;
}

const VALIDATORS: Record<EventEditorStepKey, (form: EventForm) => EventFormErrors> = {
  basics,
  when,
  schedule,
  participation,
  question,
  period,
  design: () => ({}),
};

/** Проверка одного шага - перед «Далее» */
export const validateStep = (step: number, form: EventForm): EventFormErrors =>
  VALIDATORS[stepsFor(form.type)[step].key](form);

/** Минимум для сохранения черновика - как требует POST /events: название и категория */
export function validateDraft(form: EventForm): EventFormErrors {
  const { title, categoryId } = basics(form);
  return Object.fromEntries(Object.entries({ title, categoryId }).filter(([, v]) => v));
}

export const hasErrors = (errors: EventFormErrors) => Object.values(errors).some(Boolean);
