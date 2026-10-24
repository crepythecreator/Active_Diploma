// В Vite переменные приходят через import.meta.env; вне Vite (тесты, скрипты) — значения по умолчанию
export const API_URL: string = import.meta.env?.VITE_API_URL ?? "/api";
