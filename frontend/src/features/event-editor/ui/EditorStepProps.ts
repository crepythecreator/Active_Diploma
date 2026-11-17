import type { EventForm } from "../model/form";
import type { EventFormErrors } from "../model/validate";

/** Что получает компонент полей шага от редактора */
export interface EditorStepProps {
  form: EventForm;
  errors: EventFormErrors;
  setField: <K extends keyof EventForm>(key: K, value: EventForm[K]) => void;
  /** Перейти на другой шаг (например, «укажите время на шаге 2») */
  goToStep?: (index: number) => void;
  /** Событие уже опубликовано: другие подсказки на последнем шаге */
  published?: boolean;
  /** В голосовании уже есть голоса - вопрос, варианты и режимы не меняются */
  pollLocked?: boolean;
  /** После одобрения проверяющим основные поля больше не меняются. */
  lockedAfterApproval?: boolean;
  /** Проверка пройдена: на финальном шаге показывается подтверждение. */
  reviewApproved?: boolean;
}
