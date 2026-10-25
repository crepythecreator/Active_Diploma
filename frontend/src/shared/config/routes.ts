/** Адреса страниц приложения — использовать вместо строк в коде */
export const ROUTES = {
  home: "/",
  pass: "/pass",
  events: "/events",
  login: "/login",
  profile: "/profile",
  settings: "/settings",
  about: "/about",
  notifications: "/notifications",
} as const;

/** Страница события: «/events/e1» */
export const eventPath = (id: string) => `${ROUTES.events}/${id}`;

/**
 * state ссылки: открыть страницу модалкой поверх текущей (например, событие поверх доски).
 * Без него — по прямой ссылке, из закладки — та же страница открывается целиком (см. app/router).
 */
export const OPEN_AS_MODAL = { modal: true } as const;

export const isOpenedAsModal = (state: unknown): boolean =>
  typeof state === "object" && state !== null && (state as { modal?: unknown }).modal === true;
