export type EventStatus = "DRAFT" | "ACTIVE" | "COMPLETED";
export type EventReviewStatus = "NOT_SUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";
export type EventFormat = "OFFLINE" | "ONLINE" | "HYBRID";
/** Тип встречи - подпись на обложке («Практикум · 3 часа»); необязателен */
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

/** Мероприятие с записью или голосование (один вопрос, голосуют студенты) */
export type EventType = "EVENT" | "POLL";

/** Вариант ответа; id выдаёт сервер */
export interface PollOption {
  id: string;
  text: string;
}

/** Настройки голосования - как хранит сервер и как приходят в PATCH */
export interface PollSettings {
  question: string;
  /** У нового варианта id нет - сервер выдаст */
  options: { id?: string; text: string }[];
  /** Можно выбрать несколько вариантов */
  multiple: boolean;
  /** Организатор не видит, кто за что голосовал */
  anonymous: boolean;
  /** Результаты скрыты от студентов до завершения */
  resultsHidden: boolean;
}

/**
 * Голосование в ответах API. votes - null, пока результаты не видны: они видны организатору, всем после
 * завершения и проголосовавшим, если не скрыты до итогов.
 */
export interface PollDto {
  question: string;
  options: (PollOption & { votes: number | null })[];
  multiple: boolean;
  anonymous: boolean;
  resultsHidden: boolean;
  votersCount: number;
  /** За что голосовал текущий пользователь; [] - не голосовал */
  myOptionIds: string[];
  resultsVisible: boolean;
}

/** Итоги своего голосования для организатора (GET /events/:id/poll-results) */
export interface PollResultsDto {
  votersCount: number;
  options: (PollOption & { votes: number })[];
  /** id варианта → голосов */
  byCourse: { course: number; voters: number; votes: Record<string, number> }[];
  /** Сколько проголосовало в каждый день (по последнему голосу); «2026-11-07» */
  byDay: { day: string; voters: number }[];
  /** Поимённо - только у открытого голосования */
  voters:
    | { userId: string; firstName: string; lastName: string; groupName: string | null; course: number | null; optionIds: string[]; votedAt: string }[]
    | null;
}

/** Призёр мероприятия */
export interface PrizeWinner {
  userId: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  groupName: string | null;
  course: number | null;
}

/** Призовое место: приз и призёры (один или команда; пусто - ещё не присуждено) */
export interface PrizePlace {
  place: number;
  prize: string;
  winners: PrizeWinner[];
}

/** Мероприятие в ответах API */
export interface EventDto {
  id: string;
  type: EventType;
  /** Только у голосования */
  poll?: PollDto;
  /** Призы за места: [0] - за 1 место; [] - без призов */
  prizes: string[];
  /** Места с призами и призёрами - в GET /events/:id, если призы есть */
  places?: PrizePlace[];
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
  /** null - без лимита мест */
  capacity: number | null;
  /** ISO; до какого момента запись, null - до начала */
  registrationDeadline: string | null;
  /** Стоимость участия в рублях; 0 - бесплатно */
  price: number;
  status: EventStatus;
  /** ISO - когда организатор последний раз сохранял */
  updatedAt: string;
  category: { id: string; name: string };
  /** department - подразделение организатора (показывается вместо имени), email - для связи */
  organizer: { id: string; firstName: string; lastName: string; department?: string | null; email?: string };
  /** Текущий пользователь создал мероприятие и может управлять списком редакторов. */
  isOwner: boolean;
  /** Текущий пользователь — владелец или добавленный редактор. */
  canEdit: boolean;
  /** Текущий пользователь отвечает за проверку этого направления. */
  canReview: boolean;
  reviewStatus?: EventReviewStatus;
  reviewComment?: string | null;
  submittedForReviewAt?: string | null;
  reviewedAt?: string | null;
  /** Сколько записано (все, кроме отменивших) - для CapacityMeter */
  registeredCount: number;
  /** Статус записи текущего пользователя; null - не записан */
  myRegistrationStatus: "REGISTERED" | "ATTENDED" | "MISSED" | "CANCELED" | null;

  /** Неопубликованные правки (поля как в PATCH) - только своему организатору в GET /events/:id */
  pendingChanges?: Partial<EventInput> | null;
  /** Посещение отмечено - только в GET /events/mine (явка в профиле организатора) */
  attendedCount?: number;
  /** Сколько отменили запись - только своему организатору в GET /events/:id (итоги) */
  canceledCount?: number;
  /** Скольким записавшимся ушло уведомление об изменениях - только в ответе PATCH /events/:id */
  notifiedCount?: number;

  // Подробности - приходят в GET /events/:id (в списке доски их может не быть)
  /** Заголовок блока описания: «Университет начинается с нас» */
  tagline?: string | null;
  /** Уточнение места: «2-й этаж · вход со стороны парка» */
  locationDetails?: string | null;
  program?: EventProgramItem[];
  /** «Что нужно знать»: что взять с собой, условия участия; абзацы через пустую строку */
  requirements?: string | null;
}

/** Пункт программы; время - «16:00» */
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
 * У опубликованных (ACTIVE, COMPLETED) даты есть всегда - там используется EventDto.
 */
export type OrganizerEventDto = Omit<EventDto, "startsAt" | "endsAt"> & {
  startsAt: string | null;
  endsAt: string | null;
};

/**
 * Поля мероприятия для POST /events (нужны title и categoryId) и PATCH /events/:id (любые).
 * Черновик сохраняется по шагам: незаполненное - null; полноту проверяет публикация.
 */
export interface EventInput {
  /** Только при создании */
  type?: EventType;
  /** Только у голосования */
  poll?: PollSettings;
  /** Призы за места: [0] - за 1 место; [] - без призов */
  prizes?: string[];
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
