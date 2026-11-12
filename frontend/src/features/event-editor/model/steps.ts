import type { EventType } from "@/entities/event";

/** Шаги мастера создания события; fields - ключи ошибок (как в API), по ним ошибка сервера открывает нужный шаг */
export const EVENT_EDITOR_STEPS = [
  {
    key: "basics",
    title: "Основное",
    description: "Название, описание, категория",
    heading: "О чём событие",
    lead: "Название и описание появятся в каталоге.",
    fields: ["title", "description", "categoryId", "kind"],
  },
  {
    key: "when",
    title: "Когда и где",
    description: "Дата, время, место",
    heading: "Встречаемся в университете",
    lead: "Время местное, часовой пояс университета.",
    fields: ["startsAt", "endsAt", "format", "location", "locationDetails", "onlineUrl"],
  },
  {
    key: "schedule",
    title: "Расписание",
    description: "Программа события",
    heading: "Программа события",
    lead: "Участники увидят расписание на странице события. Этот этап можно пропустить.",
    fields: ["program"],
  },
  {
    key: "participation",
    title: "Участие",
    description: "Места, запись, условия",
    heading: "Кого ждём",
    lead: "Условия помогут студентам подготовиться.",
    fields: ["capacity", "registrationDeadline", "price", "points", "requirements", "prizes"],
  },
  {
    key: "design",
    title: "Оформление",
    description: "Обложка и публикация",
    heading: "Обложка и публикация",
    lead: "Проверьте, как событие выглядит в каталоге, и опубликуйте.",
    fields: ["coverUrl", "tagline"],
  },
] as const;

/** Шаги голосования: о чём, вопрос и варианты, сроки, обложка и публикация */
export const POLL_EDITOR_STEPS = [
  {
    key: "basics",
    title: "Основное",
    description: "Название, пояснение, категория",
    heading: "О чём голосование",
    lead: "Название и пояснение появятся в каталоге.",
    fields: ["title", "description", "categoryId"],
  },
  {
    key: "question",
    title: "Вопрос",
    description: "Вопрос и варианты ответа",
    heading: "Вопрос и варианты",
    lead: "Один вопрос, от 2 до 10 вариантов. Голосуют студенты.",
    fields: ["poll"],
  },
  {
    key: "period",
    title: "Сроки",
    description: "Начало и окончание",
    heading: "Когда голосуем",
    lead: "По окончании голосование завершится само, итоги появятся у вас в «Моих событиях».",
    fields: ["startsAt", "endsAt"],
  },
  {
    key: "design",
    title: "Оформление",
    description: "Обложка и публикация",
    heading: "Обложка и публикация",
    lead: "Проверьте, как голосование выглядит в каталоге, и опубликуйте.",
    fields: ["coverUrl", "tagline"],
  },
] as const;

export type EventEditorStep = (typeof EVENT_EDITOR_STEPS)[number] | (typeof POLL_EDITOR_STEPS)[number];
export type EventEditorStepKey = EventEditorStep["key"];

/** Шаги редактора по типу: у голосования свои */
export const stepsFor = (type: EventType): readonly EventEditorStep[] =>
  type === "POLL" ? POLL_EDITOR_STEPS : EVENT_EDITOR_STEPS;

/** Шаг, на котором поле: «program.2.title» → «Расписание»; неизвестное поле - первый шаг */
export function stepOfField(field: string, type: EventType = "EVENT"): number {
  const root = field.split(".")[0];
  const index = stepsFor(type).findIndex((s) => (s.fields as readonly string[]).includes(root));
  return Math.max(0, index);
}
