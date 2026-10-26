import { useState } from "react";
import {
  useMarkAttendanceManyMutation,
  useMarkAttendanceMutation,
  type EventParticipantDto,
} from "@/entities/registration";
import { getErrorMessage } from "@/shared/api";

/** ATTENDED — пришёл, MISSED — не пришёл, REGISTERED — снять отметку */
export type AttendanceMark = EventParticipantDto["status"];

/**
 * Отметка посещения организатором: какую строку сейчас сохраняем и ошибка последней попытки.
 * «Пришёл» начисляет студенту баллы мероприятия, уход из «пришёл» (не пришёл, снять отметку) — возвращает.
 * Список в кэше меняется сразу (оптимистично), при ошибке — возвращается и показывается error.
 */
export function useMarkAttendance(eventId: string) {
  const [mark] = useMarkAttendanceMutation();
  const [markMany, many] = useMarkAttendanceManyMutation();
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string>();

  const setAttendance = async (participant: EventParticipantDto, status: AttendanceMark) => {
    setPendingUserId(participant.userId);
    setError(undefined);
    try {
      await mark({ eventId, userId: participant.userId, status }).unwrap();
    } catch (e) {
      setError(getErrorMessage(e, {}, "Не удалось сохранить отметку. Попробуйте ещё раз."));
    } finally {
      setPendingUserId(null);
    }
  };

  /** Сразу нескольким («Пришли все», «Остальные не пришли»); true — сохранено */
  const setAttendanceMany = async (participants: EventParticipantDto[], status: AttendanceMark): Promise<boolean> => {
    if (participants.length === 0) return true;
    setError(undefined);
    try {
      await markMany({ eventId, userIds: participants.map((p) => p.userId), status }).unwrap();
      return true;
    } catch (e) {
      setError(getErrorMessage(e, {}, "Не удалось сохранить отметки. Попробуйте ещё раз."));
      return false;
    }
  };

  return { setAttendance, setAttendanceMany, pendingUserId, bulkPending: many.isLoading, error };
}
