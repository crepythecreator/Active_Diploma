import { EventTicketCover } from "@/entities/event";
import { plural } from "@/shared/lib";
import { CheckIcon } from "@/shared/ui";
import { joinLocal } from "../model/form";
import { CoverUploader } from "./CoverUploader";
import type { EditorStepProps } from "./EditorStepProps";
import { OrganizerCard } from "./OrganizerCard";
import { PublishChecklist } from "./PublishChecklist";
import styles from "./DesignStep.module.css";

/**
 * Шаг 5 «Оформление»: превью обложки (как в каталоге) и загрузка своей, справа - сводка шагов
 * со ссылками «Изменить», организатор и что произойдёт после публикации.
 */
export function DesignStep({ form, setField, goToStep, published, lockedAfterApproval = false, reviewApproved = false }: EditorStepProps) {
  const seats = Number(form.capacity);
  const isPoll = form.type === "POLL";
  const preview = {
    type: form.type,
    title: form.title.trim(),
    kind: form.kind || null,
    format: form.format,
    coverUrl: form.coverUrl || null,
    startsAt: joinLocal(form.startDate, form.startTime),
    endsAt: joinLocal(form.endDate || form.startDate, form.endTime),
  };
  const note = isPoll
    ? published
      ? "Изменения сразу появятся в каталоге и на странице голосования."
      : "После публикации голосование появится в каталоге; студенты смогут голосовать с указанного начала."
    : null;

  return (
    <div className={styles.step}>
      <div className={styles.columns}>
        <div className={styles.coverColumn}>
          <div className={styles.preview}>
            <EventTicketCover event={preview} />
          </div>
          <CoverUploader coverUrl={form.coverUrl} onChange={(url) => setField("coverUrl", url)} disabled={lockedAfterApproval} />
        </div>

        <div className={styles.summaryColumn}>
          {reviewApproved && (
            <div className={styles.verified} role="status">
              <span className={styles.verifiedIcon} aria-hidden="true"><CheckIcon width={18} height={18} /></span>
              <span>
                <strong>Событие проверено</strong>
                <small>Можно публиковать. Название, категория, обложка, баллы и стоимость зафиксированы.</small>
              </span>
            </div>
          )}
          <h3 className={styles.summaryTitle}>Проверьте перед публикацией</h3>
          <PublishChecklist form={form} onEdit={(step) => goToStep?.(step)} />
          <OrganizerCard />
          <p className={styles.afterNote}>
            {note ??
              (published
              ? "Изменения сразу появятся в каталоге и на странице события."
              : seats > 0
                ? `После публикации событие появится в каталоге и откроется запись на ${seats} ${plural(seats, ["место", "места", "мест"])}.`
                : "После публикации событие появится в каталоге и откроется запись.")}
          </p>
        </div>
      </div>
    </div>
  );
}
