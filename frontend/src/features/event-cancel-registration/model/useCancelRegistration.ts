import { useCancelRegistrationMutation } from "@/entities/registration";
import { getErrorMessage } from "@/shared/api";

/** Отмена записи: только до начала мероприятия; обновляются места, статус записи и «Ты в списке» */
export function useCancelRegistration() {
  const [cancel, { isLoading, originalArgs, error, reset }] = useCancelRegistrationMutation();
  return {
    cancel: (eventId: string) => cancel(eventId),
    /** id мероприятия, запись на которое отменяется прямо сейчас */
    pendingEventId: isLoading ? originalArgs : undefined,
    errorEventId: error ? originalArgs : undefined,
    errorMessage: error ? getErrorMessage(error) : undefined,
    resetError: reset,
  };
}
