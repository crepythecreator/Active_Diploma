import { useRegisterForEventMutation } from "@/entities/registration";
import { getErrorMessage } from "@/shared/api";

/**
 * Запись студента на мероприятие. RTK Query сам обновит карточку (счётчик мест, «Вы записаны»)
 * и список записей — мутация инвалидирует Event:id и Registration.
 * Ошибку («Мест нет», «Запись закрыта…») показываем у того мероприятия, на которое записывались.
 */
export function useEventRegistration() {
  const [register, { isLoading, originalArgs, error, reset }] = useRegisterForEventMutation();
  return {
    register: (eventId: string) => register(eventId),
    /** id мероприятия, на которое идёт запись прямо сейчас */
    pendingEventId: isLoading ? originalArgs : undefined,
    /** id мероприятия, запись на которое не удалась */
    errorEventId: error ? originalArgs : undefined,
    errorMessage: error ? getErrorMessage(error) : undefined,
    resetError: reset,
  };
}
