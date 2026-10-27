import type { EventParticipantDto } from "@/entities/registration";

const cell = (value: string | number | null) => {
  const text = value === null ? "" : String(value);
  return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/**
 * Список участников в CSV для Excel: разделитель «;» (русская локаль), BOM - чтобы кириллица открылась
 * без выбора кодировки.
 */
export function participantsCsv(participants: EventParticipantDto[]): string {
  const rows = [
    ["Фамилия", "Имя", "Группа", "Курс", "Почта", "Посещение", "Дата записи"],
    ...participants.map((p) => [
      p.lastName,
      p.firstName,
      p.groupName,
      p.course,
      p.email,
      p.status === "ATTENDED" ? "пришли" : p.status === "MISSED" ? "не пришли" : "",
      new Date(p.registeredAt).toLocaleString("ru-RU"),
    ]),
  ];
  return `﻿${rows.map((r) => r.map(cell).join(";")).join("\r\n")}`;
}
