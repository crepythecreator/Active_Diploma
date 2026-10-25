import type { EventDto, EventsQuery } from "@/entities/event";

/** Без регистра и с «ё» = «е»: «зелёный» находится по «зеленый» */
const normalize = (text: string) => text.toLowerCase().replaceAll("ё", "е");

/**
 * Поиск, категория и сортировка по уже загруженным событиям месяца (на клиенте, без запроса).
 * Ищет по названию, описанию, месту, категории и организатору.
 */
export function filterEvents(events: EventDto[], { q, categoryId, sort = "date_asc" }: EventsQuery): EventDto[] {
  const words = q ? normalize(q).split(/\s+/).filter(Boolean) : [];

  const filtered = events.filter((e) => {
    if (categoryId && e.category.id !== categoryId) return false;
    if (words.length === 0) return true;
    const haystack = normalize(
      [e.title, e.description, e.location ?? "", e.category.name, e.organizer.firstName, e.organizer.lastName].join(" "),
    );
    return words.every((w) => haystack.includes(w));
  });

  const direction = sort === "date_desc" ? -1 : 1;
  return filtered.sort((a, b) => direction * a.startsAt.localeCompare(b.startsAt));
}

/** Категории, которые есть среди событий (без повторов, по алфавиту) — для чипов фильтра без отдельного запроса */
export function categoriesOf(events: EventDto[]): EventDto["category"][] {
  const byId = new Map(events.map((e) => [e.category.id, e.category]));
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, "ru"));
}
