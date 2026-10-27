import { fromMinutes, toMinutes } from "@/shared/lib";
import type { EventProgramItem } from "./types";

/** Время пункта - в пределах суток: «24:10» не бывает */
const LAST_MINUTE = 23 * 60 + 59;
const clock = (minutes: number) => fromMinutes(Math.min(Math.max(minutes, 0), LAST_MINUTE));

/** Сдвинуть всю программу на столько же, на сколько сдвинули начало события (минуты, можно отрицательно) */
export function shiftProgram<T extends EventProgramItem>(items: T[], minutes: number): T[] {
  if (minutes === 0) return items;
  return items.map((item) => ({
    ...item,
    start: clock(toMinutes(item.start) + minutes),
    end: clock(toMinutes(item.end) + minutes),
  }));
}

/**
 * Переставить пункт from на место to и пересчитать время: расписание начинается там же, длительность
 * едет вместе с пунктом, промежутки (перерывы без пункта) остаются на своих местах по порядку.
 * «15:00–15:20 Знакомство, 15:20–16:00 Команды» → «15:00–15:40 Команды, 15:40–16:00 Знакомство».
 */
export function reorderProgram<T extends EventProgramItem>(items: T[], from: number, to: number): T[] {
  if (from === to) return items;
  const minutes = items.map((i) => ({ start: toMinutes(i.start), end: toMinutes(i.end) }));
  // Промежуток после каждой позиции (по исходному порядку); пересечения не переносим
  const gaps = minutes.slice(0, -1).map((slot, i) => Math.max(0, minutes[i + 1].start - slot.end));

  const moved = [...items];
  const [item] = moved.splice(from, 1);
  moved.splice(to, 0, item);

  let cursor = Math.min(...minutes.map((m) => m.start));
  return moved.map((current, i) => {
    const start = cursor;
    const end = start + Math.max(0, toMinutes(current.end) - toMinutes(current.start));
    cursor = end + (gaps[i] ?? 0);
    return { ...current, start: clock(start), end: clock(end) };
  });
}
