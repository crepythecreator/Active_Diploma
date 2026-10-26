export type EventStatus = "DRAFT" | "ACTIVE" | "COMPLETED";
export type EventFormat = "OFFLINE" | "ONLINE" | "HYBRID";
/** Тип встречи — подпись на обложке («Практикум · 3 часа»); необязателен */
export type EventKind =
  | "LECTURE"
  | "WORKSHOP"
  | "PRACTICUM"
  | "MASTERCLASS"
  | "MEETING"
  | "COMPETITION"
  | "HACKATHON"
  | "EXCURSION"
  | "CAMPAIGN"
  | "FESTIVAL";

/** Мероприятие в ответах API */
export interface EventDto {
  id: string;
  title: string;
  description: string;
  location: string | null;
  kind: EventKind | null;
  format: EventFormat;
  onlineUrl: string | null;
  coverUrl: string | null;
  /** ISO */
  startsAt: string;
  endsAt: string;
  points: number;
  /** null — без лимита мест */
  capacity: number | null;
  /** ISO; до какого момента запись, null — до начала */
  registrationDeadline: string | null;
  /** Стоимость участия в рублях; 0 — бесплатно */
  price: number;
  status: EventStatus;
  /** ISO — когда организатор последний раз сохранял */
  updatedAt: string;
  category: { id: string; name: string };
  /** department — подразделение организатора (показывается вместо имени), email — для связи */
  organizer: { id: string; firstName: string; lastName: string; department?: string | null; email?: string };
  /** Сколько записано (все, кроме отменивших) — для CapacityMeter */
  registeredCount: number;
  /** Статус записи текущего пользователя; null — не записан */
  myRegistrationStatus: "REGISTERED" | "ATTENDED" | "MISSED" | "CANCELED" | null;

  /** Неопубликованные правки (поля как в PATCH) — только своему организатору в GET /events/:id */
  pendingChanges?: Partial<EventInput> | null;
  /** Посещение отмечено — только в GET /events/mine (явка в профиле организатора) */
  attendedCount?: number;
  /** Сколько отменили запись — только своему организатору в GET /events/:id (итоги) */
  canceledCount?: number;
  /** Скольким записавшимся ушло уведомление об изменениях — только в ответе PATCH /events/:id */
  notifiedCount?: number;

  // Подробности — приходят в GET /events/:id (в списке доски их может не быть)
  /** Заголовок блока описания: «Университет начинается с нас» */
  tagline?: string | null;
  /** Уточнение места: «2-й этаж · вход со стороны парка» */
  locationDetails?: string | null;
  program?: EventProgramItem[];
  /** «Что нужно знать»: что взять с собой, условия участия; абзацы через пустую строку */
  requirements?: string | null;
}

/** Пункт программы; время — «16:00» */
export interface EventProgramItem {
  start: string;
  end: string;
  title: string;
  description?: string | null;
  /** Ведущий: «Елена Волкова», «Команда студсовета» */
  host?: string | null;
}

/** Фильтры доски (GET /events) */
export interface EventsQuery {
  q?: string;
  categoryId?: string;
  format?: EventFormat;
  dateFrom?: string;
  dateTo?: string;
  /** По дате начала: ближайшие первыми (по умолчанию) или поздние первыми */
  sort?: EventsSort;
}

export type EventsSort = "date_asc" | "date_desc";

/**
 * Мероприятие глазами организатора (GET /events/mine, редактор): у черновика может не быть дат.
 * У опубликованных (ACTIVE, COMPLETED) даты есть всегда — там используется EventDto.
 */
export type OrganizerEventDto = Omit<EventDto, "startsAt" | "endsAt"> & {
  startsAt: string | null;
  endsAt: string | null;
};

/**
 * Поля мероприятия для POST /events (нужны title и categoryId) и PATCH /events/:id (любые).
 * Черновик сохраняется по шагам: незаполненное — null; полноту проверяет публикация.
 */
export interface EventInput {
  title: string;
  categoryId: string;
  description?: string;
  kind?: EventKind | null;
  format?: EventFormat;
  startsAt?: string | null;
  endsAt?: string | null;
  location?: string | null;
  locationDetails?: string | null;
  onlineUrl?: string | null;
  coverUrl?: string | null;
  tagline?: string | null;
  program?: EventProgramItem[];
  requirements?: string | null;
  points?: number;
  capacity?: number | null;
  registrationDeadline?: string | null;
  price?: number;
}
