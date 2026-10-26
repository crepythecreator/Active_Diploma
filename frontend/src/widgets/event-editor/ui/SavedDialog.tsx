import { eventPath } from "@/shared/config";
import { plural } from "@/shared/lib";
import { Button, ButtonLink, CheckCircleIcon, Modal } from "@/shared/ui";
import styles from "./SavedDialog.module.css";

export interface SavedDialogProps {
  open: boolean;
  eventId?: string;
  /** false — сохранять было нечего, изменений не было */
  changed: boolean;
  /** Скольким записавшимся ушло уведомление об изменениях */
  notified: number;
  onClose: () => void;
}

/** После «Сохранить изменения» у опубликованного: «Событие изменено» → на страницу события или остаться в редакторе */
export function SavedDialog({ open, eventId, changed, notified, onClose }: SavedDialogProps) {
  return (
    <Modal open={open} onClose={onClose} label={changed ? "Событие изменено" : "Изменений нет"} width={480}>
      {(close) => (
        <div className={styles.body}>
          <CheckCircleIcon className={styles.icon} width={32} height={32} />
          <h2 className={styles.title}>{changed ? "Событие изменено" : "Изменений нет"}</h2>
          <p className={styles.text}>
            {!changed
              ? "Событие уже в актуальном виде — сохранять было нечего."
              : notified > 0
                ? `Студенты уже видят новую версию. ${notified} ${plural(notified, ["записавшемуся", "записавшимся", "записавшимся"])} отправлено уведомление об изменениях.`
                : "Студенты уже видят новую версию — на доске мероприятий и на странице события."}
          </p>
          <div className={styles.actions}>
            <Button variant="outline" onClick={close}>
              Остаться в редакторе
            </Button>
            {/* Фокус — на основном действии: Enter сразу открывает событие */}
            {eventId && (
              <ButtonLink to={eventPath(eventId)} autoFocus>
                Перейти к событию
              </ButtonLink>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
