export type EventStatus = "DRAFT" | "ACTIVE" | "COMPLETED";
export type EventFormat = "OFFLINE" | "ONLINE" | "HYBRID";

/** Мероприятие в ответах API */
export interface EventDto {
  id: string;
  title: string;
  description: string;
  location: string | null;
  format: EventFormat;
  onlineUrl: string | null;
  coverUrl: string | null;
  /** ISO */
  startsAt: string;
  endsAt: string;
  points: number;
  /** null — без лимита мест */
  capacity: number | null;
  status: EventStatus;
  category: { id: string; name: string };
  /** department — подразделение организатора (показывается вместо имени), email — для связи */
  organizer: { id: string; firstName: string; lastName: string; department?: string | null; email?: string };
  /** Сколько записано (REGISTERED + ATTENDED) — для CapacityMeter */
  registeredCount: number;
  /** Статус записи текущего пользователя; null — не записан */
  myRegistrationStatus: "REGISTERED" | "ATTENDED" | "CANCELED" | null;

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

export interface EventInput {
  title: string;
  description: string;
  location?: string | null;
  format: EventFormat;
  onlineUrl?: string | null;
  coverUrl?: string | null;
  startsAt: string;
  endsAt: string;
  points: number;
  capacity: number | null;
  categoryId: string;
  tagline?: string | null;
  locationDetails?: string | null;
  program?: EventProgramItem[];
  requirements?: string | null;
}
