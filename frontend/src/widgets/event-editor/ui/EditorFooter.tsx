import type { EventEditorPending } from "@/features/event-editor";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, Button } from "@/shared/ui";
import styles from "./EventEditor.module.css";

export interface EditorFooterProps {
  step: number;
  total: number;
  /** Название предыдущего шага: «Назад: Основное»; нет - первый шаг */
  prevTitle?: string;
  /** Название следующего шага; нет - последний шаг */
  nextTitle?: string;
  /** Опубликованное: «Сохранить изменения» вместо «Сохранить черновик» и «Опубликовать» */
  published: boolean;
  /** Голосование: «Опубликовать голосование» */
  isPoll?: boolean;
  pending: EventEditorPending | null;
  onBack: () => void;
  onSave: () => void;
  reviewPending?: boolean;
  reviewApproved?: boolean;
  publishOnSubmit?: boolean;
  isOwner?: boolean;
  loadingCategories?: boolean;
}

/**
 * Кнопки шага. ПК: слева «Шаг 1 из 5» (на первом шаге) или «← Назад: …», справа «Сохранить черновик» и «Далее: …».
 * Телефон: «Далее» на всю ширину, под ней «Назад» и «Сохранить черновик».
 * Основная кнопка - submit формы шага, поэтому срабатывает и Enter в поле.
 */
export function EditorFooter({ step, total, prevTitle, nextTitle, published, isPoll = false, pending, onBack, onSave, reviewPending = false, reviewApproved = false, publishOnSubmit = false, isOwner = false, loadingCategories = false }: EditorFooterProps) {
  const busy = pending !== null;
  const checkingCategory = !nextTitle && !published && !reviewApproved && loadingCategories;
  const waitingForOwner = !nextTitle && publishOnSubmit && !isOwner;
  const saveLabel = published || reviewApproved ? "Сохранить изменения" : "Сохранить черновик";
  const nextLabel =
    pending === "next" ? "Сохраняем…"
    : pending === "review" ? "Отправляем…"
    : pending === "publish" ? "Публикуем…"
    : reviewPending && !nextTitle ? "Ожидает проверки"
    : checkingCategory ? "Проверяем направление…"
    : waitingForOwner ? "Ожидает публикации владельцем"
    : nextTitle ? `Далее: ${nextTitle}`
    : published ? saveLabel
    : publishOnSubmit ? isPoll ? "Опубликовать голосование" : "Опубликовать событие"
    : isPoll ? "Отправить голосование на проверку"
    : "Отправить на проверку";

  return (
    <div className={styles.footer}>
      {prevTitle ? (
        <Button variant="outline" className={styles.backButton} leftIcon={<ArrowLeftIcon />} onClick={onBack} disabled={busy}>
          Назад: {prevTitle}
        </Button>
      ) : (
        <p className={styles.counter}>
          Шаг {step + 1} из {total}
        </p>
      )}
      <div className={styles.footerActions}>
        {/* На последнем шаге опубликованного основная кнопка и так сохраняет */}
        {(nextTitle || !published) && (
          // На последнем шаге «Сохранить черновик» - кнопкой с обводкой рядом с «Опубликовать»
          <Button
            variant={nextTitle ? "text" : "outline"}
            className={[styles.saveButton, !nextTitle && styles.saveOutline].filter(Boolean).join(" ")}
            onClick={onSave}
            disabled={busy}
          >
            {pending === "draft" ? "Сохраняем…" : saveLabel}
          </Button>
        )}
        <Button
          type="submit"
          className={styles.nextButton}
          disabled={busy || checkingCategory || waitingForOwner || (!nextTitle && reviewPending)}
          rightIcon={busy ? undefined : nextTitle ? <ArrowRightIcon /> : !published ? <ArrowUpRightIcon /> : undefined}
        >
          {nextLabel}
        </Button>
      </div>
    </div>
  );
}
