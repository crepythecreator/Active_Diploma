/** Адреса страниц приложения - использовать вместо строк в коде */
export const ROUTES = {
  home: "/",
  /** Старый адрес пропуска - перенаправляет в профиль */
  pass: "/pass",
  events: "/events",
  registrations: "/registrations",
  achievements: "/achievements",
  login: "/login",
  register: "/register",
  documents: "/documents",
  profile: "/profile",
  settings: "/settings",
  about: "/about",
  notifications: "/notifications",
  /** Организатор: свои мероприятия и создание нового */
  organizerEvents: "/organizer/events",
  eventNew: "/organizer/events/new",
  /** Администратор: обзор, группы, пользователи */
  admin: "/admin",
  adminGroups: "/admin/groups",
  adminUsers: "/admin/users",
  adminCategories: "/admin/categories",
  organizerReviews: "/organizer/reviews",
} as const;

export const documentPath = (slug: string) => `${ROUTES.documents}/${encodeURIComponent(slug)}`;

/** Студенты группы: «/admin/groups/ЮР-101» */
export const adminGroupPath = (groupName: string) => `${ROUTES.adminGroups}/${encodeURIComponent(groupName)}`;

/** Карточка студента для администратора: «/admin/students/u1» */
export const adminStudentPath = (id: string) => `${ROUTES.admin}/students/${id}`;

/** Редактор сохранённого мероприятия (черновика или опубликованного): «/organizer/events/e1/edit» */
export const eventEditPath = (id: string) => `${ROUTES.organizerEvents}/${id}/edit`;

/** Страница события: «/events/e1» */
export const eventPath = (id: string) => `${ROUTES.events}/${id}`;

/**
 * state ссылки: открыть страницу модалкой поверх текущей (например, событие поверх доски).
 * Без него - по прямой ссылке, из закладки - та же страница открывается целиком (см. app/router).
 */
export const OPEN_AS_MODAL = { modal: true } as const;

export const isOpenedAsModal = (state: unknown): boolean =>
  typeof state === "object" && state !== null && (state as { modal?: unknown }).modal === true;

/**
 * Куда вернуть после входа: ProtectedRoute кладёт в state { from: "/profile" }.
 * Принимаем только внутренние пути - не «//evil.example».
 */
export function getRedirectFrom(state: unknown): string | undefined {
  const from = typeof state === "object" && state !== null ? (state as { from?: unknown }).from : undefined;
  return typeof from === "string" && from.startsWith("/") && !from.startsWith("//") ? from : undefined;
}
