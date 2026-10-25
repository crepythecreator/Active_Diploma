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
  organizer: { id: string; firstName: string; lastName: string };
  /** Сколько записано (REGISTERED + ATTENDED) — для CapacityMeter */
  registeredCount: number;
  /** Статус записи текущего пользователя; null — не записан */
  myRegistrationStatus: "REGISTERED" | "ATTENDED" | "CANCELED" | null;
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
}
