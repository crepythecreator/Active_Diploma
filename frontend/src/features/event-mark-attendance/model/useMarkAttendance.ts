import { useState } from "react";
import { useMarkAttendanceMutation, type EventParticipantDto } from "@/entities/registration";
import { getErrorMessage } from "@/shared/api";

/**
 * Отметка посещения организатором: какую строку сейчас сохраняем и ошибка последней попытки.
 * Отметка начисляет студенту баллы мероприятия, снятие отметки — возвращает как было.
 */
export function useMarkAttendance(eventId: string) {
  const [mark] = useMarkAttendanceMutation();
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string>();

  const setAttendance = async (participant: EventParticipantDto, attended: boolean) => {
    setPendingUserId(participant.userId);
    setError(undefined);
    try {
      await mark({ eventId, userId: participant.userId, status: attended ? "ATTENDED" : "REGISTERED" }).unwrap();
    } catch (e) {
      setError(getErrorMessage(e, {}, "Не удалось сохранить отметку. Попробуйте ещё раз."));
    } finally {
      setPendingUserId(null);
    }
  };

  return { setAttendance, pendingUserId, error };
}
