import type { EventFormat, EventInput, EventKind, EventProgramItem, OrganizerEventDto } from "@/entities/event";

/** Пункт программы в форме: id - только на клиенте (ключ списка и перетаскивание), на сервер не уходит */
export interface ProgramItemForm extends EventProgramItem {
  id: string;
}

let programSeq = 0;
/** Без crypto.randomUUID: по http с телефона (не localhost) он недоступен */
export const newProgramItemId = () => `item-${++programSeq}`;

/**
 * Состояние формы редактора - как в полях ввода (строки), а не как в API:
 * дата и время отдельно, числа строкой. В API превращает toEventInput, обратно - formFromEvent.
 */
export interface EventForm {
  // 1. Основное
  title: string;
  description: string;
  categoryId: string;
  /** "" - тип не выбран */
  kind: EventKind | "";
  // 2. Когда и где
  format: EventFormat;
  /** «2026-11-20» */
  startDate: string;
  /** «16:00» */
  startTime: string;
  /** Пусто - в тот же день */
  endDate: string;
  endTime: string;
  location: string;
  locationDetails: string;
  onlineUrl: string;
  // 3. Расписание
  program: ProgramItemForm[];
  // 4. Участие
  capacity: string;
  /** ISO; пусто - запись до начала */
  registrationDeadline: string;
  /** Платное участие; стоимость - в price (рубли) */
  paid: boolean;
  price: string;
  /** Пусто - 0 баллов */
  points: string;
  requirements: string;
  // 5. Оформление
  coverUrl: string;
  tagline: string;
}

export const emptyEventForm = (): EventForm => ({
  title: "",
  description: "",
  categoryId: "",
  kind: "",
  format: "OFFLINE",
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
  location: "",
  locationDetails: "",
  onlineUrl: "",
  program: [],
  capacity: "",
  registrationDeadline: "",
  paid: false,
  price: "",
  points: "",
  requirements: "",
  coverUrl: "",
  tagline: "",
});

const pad = (n: number) => String(n).padStart(2, "0");
/** ISO → дата и время в часовом поясе браузера: { date: «2026-11-20», time: «16:00» } */
function splitLocal(iso: string | null): { date: string; time: string } {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}

/** Дата и время из полей → ISO; не хватает любой части - null */
export function joinLocal(date: string, time: string): string | null {
  if (!date || !time) return null;
  const d = new Date(`${date}T${time}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/**
 * Опубликованное с неопубликованными правками: правки (pendingChanges) поверх полей события -
 * так редактор продолжает с того места, где организатор остановился.
 */
export function withPendingChanges(event: OrganizerEventDto): OrganizerEventDto {
  const pending = event.pendingChanges;
  if (!pending) return event;
  const { categoryId, ...fields } = pending;
  return {
    ...event,
    ...(fields as Partial<OrganizerEventDto>),
    category: categoryId ? { id: categoryId, name: event.category.name } : event.category,
  };
}

export function formFromEvent(event: OrganizerEventDto): EventForm {
  const start = splitLocal(event.startsAt);
  const end = splitLocal(event.endsAt);
  return {
    title: event.title,
    description: event.description,
    categoryId: event.category.id,
    kind: event.kind ?? "",
    format: event.format,
    startDate: start.date,
    startTime: start.time,
    // Окончание в тот же день - поле даты окончания пустое
    endDate: end.date && end.date !== start.date ? end.date : "",
    endTime: end.time,
    location: event.location ?? "",
    locationDetails: event.locationDetails ?? "",
    onlineUrl: event.onlineUrl ?? "",
    program: (event.program ?? []).map((item) => ({ ...item, id: newProgramItemId() })),
    capacity: event.capacity === null ? "" : String(event.capacity),
    registrationDeadline: event.registrationDeadline ?? "",
    paid: event.price > 0,
    price: event.price > 0 ? String(event.price) : "",
    points: event.points > 0 ? String(event.points) : "",
    requirements: event.requirements ?? "",
    coverUrl: event.coverUrl ?? "",
    tagline: event.tagline ?? "",
  };
}

const textOrNull = (value: string) => value.trim() || null;
const numberOrNull = (value: string) => (value.trim() === "" ? null : Number(value));

/** Форма → тело POST/PATCH. Отправляем все поля: черновик сохраняется целиком, незаполненное - null */
export function toEventInput(form: EventForm): EventInput {
  const online = form.format !== "OFFLINE";
  const offline = form.format !== "ONLINE";
  return {
    title: form.title.trim(),
    categoryId: form.categoryId,
    description: form.description.trim(),
    kind: form.kind || null,
    format: form.format,
    startsAt: joinLocal(form.startDate, form.startTime),
    endsAt: joinLocal(form.endDate || form.startDate, form.endTime),
    // Поля другого формата не храним: перешли на онлайн - адрес больше не нужен
    location: offline ? textOrNull(form.location) : null,
    locationDetails: offline ? textOrNull(form.locationDetails) : null,
    onlineUrl: online ? textOrNull(form.onlineUrl) : null,
    program: form.program.map(({ id: _id, ...item }) => ({
      ...item,
      title: item.title.trim(),
      description: item.description?.trim() || null,
      host: item.host?.trim() || null,
    })),
    capacity: numberOrNull(form.capacity),
    registrationDeadline: form.registrationDeadline || null,
    price: form.paid ? (numberOrNull(form.price) ?? 0) : 0,
    points: numberOrNull(form.points) ?? 0,
    requirements: textOrNull(form.requirements),
    coverUrl: textOrNull(form.coverUrl),
    tagline: textOrNull(form.tagline),
  };
}

/** Время события в пределах одного дня - в него должны уложиться пункты программы; null - дата или время не указаны */
export interface EventWindow {
  date: string;
  start: string;
  end: string;
}

export function eventWindow(form: EventForm): EventWindow | null {
  if (!form.startDate || !form.startTime || !form.endTime) return null;
  // Многодневное (из старых данных): программа - в пределах суток начала
  const sameDay = !form.endDate || form.endDate === form.startDate;
  return { date: form.startDate, start: form.startTime, end: sameDay ? form.endTime : "23:55" };
}
