import { Link } from "react-router-dom";
import type { EventReviewStatus, EventStatus } from "@/entities/event";
import { ROUTES } from "@/shared/config";
import { ArrowLeftIcon } from "@/shared/ui";
import styles from "./EventEditor.module.css";

const STATUS: Record<EventStatus, { badge: string; note: string }> = {
  DRAFT: { badge: "Черновик", note: "Не опубликован в каталоге" },
  ACTIVE: { badge: "Опубликовано", note: "Видно в каталоге" },
  COMPLETED: { badge: "Завершено", note: "Изменить нельзя" },
};

export interface EditorHeaderProps {
  status: EventStatus;
  /** Ещё не сохраняли: «Новое событие» */
  isNew: boolean;
  /** Голосование - свои заголовки */
  isPoll?: boolean;
  /** Когда сохранили в этот раз: «· сохранено в 14:32» */
  savedAt: Date | null;
  /** Опубликованное: есть правки, которые студенты ещё не видят */
  hasUnpublishedChanges?: boolean;
  /** «Отменить изменения» - вернуть опубликованную версию */
  onDiscard?: () => void;
  reviewStatus?: EventReviewStatus;
  reviewComment?: string | null;
}

const timeOf = (d: Date) => d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

/** Шапка редактора: «← Мои события», раздел, заголовок, статус публикации и пояснение */
export function EditorHeader({ status, isNew, isPoll = false, savedAt, hasUnpublishedChanges = false, onDiscard, reviewStatus, reviewComment }: EditorHeaderProps) {
  const published = status !== "DRAFT";
  const noun = isPoll ? "голосование" : "событие";
  return (
    <header className={styles.header}>
      <Link to={ROUTES.organizerEvents} className={styles.back}>
        <ArrowLeftIcon />
        Мои события
      </Link>
      <p className={styles.eyebrow}>
        Кабинет организатора / {published ? "Редактирование" : isNew ? (isPoll ? "Новое голосование" : "Новое событие") : "Черновик"}
      </p>
      <h1 className={styles.title}>{published ? `Редактировать ${noun}` : `Создать ${noun}`}</h1>
      <p className={styles.status}>
        <span className={styles.badge}>
          {status === "DRAFT" && reviewStatus === "PENDING"
            ? "На проверке"
            : status === "DRAFT" && reviewStatus === "APPROVED"
              ? "Проверено"
            : status === "DRAFT" && reviewStatus === "REJECTED"
              ? "Отклонено"
              : STATUS[status].badge}
        </span>
        <span className={styles.statusNote} aria-live="polite">
          {hasUnpublishedChanges
            ? "Есть неопубликованные изменения"
            : reviewStatus === "PENDING"
              ? "Ответственный проверяет мероприятие"
              : reviewStatus === "APPROVED" && status === "DRAFT"
                ? "Проверка пройдена — владелец может опубликовать событие"
              : reviewStatus === "REJECTED"
                ? reviewComment || "Нужно исправить замечания и отправить повторно"
                : STATUS[status].note}
          {savedAt && ` · сохранено в ${timeOf(savedAt)}`}
        </span>
        {hasUnpublishedChanges && onDiscard && (
          <button type="button" className={styles.discard} onClick={onDiscard}>
            Отменить изменения
          </button>
        )}
      </p>
      {status === "DRAFT" && reviewStatus === "REJECTED" && reviewComment && (
        <div className={styles.reviewComment} role="alert">
          <strong>Что нужно исправить</strong>
          <p>{reviewComment}</p>
        </div>
      )}
      <p className={styles.lead}>
        {isPoll
          ? published
            ? "Голосование уже в каталоге. Правки сохраняются в черновик - студенты увидят их после «Сохранить изменения»."
            : "Задайте вопрос и варианты. До публикации голосование видите только вы."
          : published
            ? "Событие уже в каталоге. Правки сохраняются в черновик - студенты увидят их после «Сохранить изменения»."
            : "Расскажите о встрече. До публикации событие видит только ваша команда."}
      </p>
      <p className={styles.requiredNote}>* Обязательные поля</p>
    </header>
  );
}
