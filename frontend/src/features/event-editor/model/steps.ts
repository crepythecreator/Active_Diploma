/** Шаги мастера создания события; fields — ключи ошибок (как в API), по ним ошибка сервера открывает нужный шаг */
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
    fields: ["capacity", "registrationDeadline", "price", "points", "requirements"],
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

export type EventEditorStep = (typeof EVENT_EDITOR_STEPS)[number];
export type EventEditorStepKey = EventEditorStep["key"];

/** Шаг, на котором поле: «program.2.title» → «Расписание»; неизвестное поле — первый шаг */
export function stepOfField(field: string): number {
  const root = field.split(".")[0];
  const index = EVENT_EDITOR_STEPS.findIndex((s) => (s.fields as readonly string[]).includes(root));
  return Math.max(0, index);
}
