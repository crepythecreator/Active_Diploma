import { useState } from "react";
import { useNotifyEventParticipantsMutation } from "@/entities/notification";
import { getErrorMessage, getFieldErrors } from "@/shared/api";
import { plural } from "@/shared/lib";
import { Alert, Button, CheckCircleIcon, Modal, Textarea } from "@/shared/ui";
import styles from "./NotifyParticipantsDialog.module.css";

/** Как на сервере (validators/notifications.schema.ts) */
const MESSAGE_MAX = 1000;

export interface NotifyParticipantsDialogProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  /** Сколько получат — для подписи; точное число вернёт сервер */
  recipients: number;
}

/** «Отправлено 3 участникам» */
const toParticipants = (n: number) => `${n} ${plural(n, ["участнику", "участникам", "участникам"])}`;
/** «Получат 3 участника» */
const participantsCount = (n: number) => `${n} ${plural(n, ["участник", "участника", "участников"])}`;

/**
 * «Написать всем»: сообщение уходит уведомлением на сайте каждому записавшемуся (колокольчик в шапке),
 * по нажатию на уведомление открывается страница события. После отправки — подтверждение «Отправлено N».
 */
export function NotifyParticipantsDialog({ open, onClose, eventId, recipients }: NotifyParticipantsDialogProps) {
  const [notify, { isLoading }] = useNotifyEventParticipantsMutation();
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState<number | null>(null);

  // Закрыли — в следующий раз начинаем с чистого листа
  const close = () => {
    onClose();
    setMessage("");
    setError(undefined);
    setSent(null);
  };

  const send = async () => {
    if (!message.trim()) return setError("Напишите сообщение");
    setError(undefined);
    try {
      const result = await notify({ eventId, message: message.trim() }).unwrap();
      setSent(result.sent);
    } catch (e) {
      setError(getFieldErrors(e).message ?? getErrorMessage(e, {}, "Не удалось отправить. Попробуйте ещё раз."));
    }
  };

  return (
    <Modal open={open} onClose={close} label="Сообщение участникам" width={520}>
      {(animatedClose) =>
        sent !== null ? (
          <div className={styles.body}>
            <CheckCircleIcon className={styles.doneIcon} width={32} height={32} />
            <h2 className={styles.title}>Отправлено {toParticipants(sent)}</h2>
            <p className={styles.lead}>Сообщение появится у них в уведомлениях на сайте.</p>
            <Button fullWidth onClick={animatedClose}>
              Готово
            </Button>
          </div>
        ) : (
          <form
            className={styles.body}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <h2 className={styles.title}>Сообщение участникам</h2>
            <p className={styles.lead}>
              Получат {participantsCount(recipients)} — уведомлением на сайте. Подойдёт для напоминания о времени, месте или
              изменениях.
            </p>
            <Textarea
              id="notify-message"
              label="Сообщение"
              required
              rows={5}
              maxLength={MESSAGE_MAX}
              placeholder="Например: встречаемся у входа в корпус Б в 15:50, не забудьте студенческий"
              hint={`${message.length} / ${MESSAGE_MAX}`}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setError(undefined);
              }}
            />
            {error && <Alert>{error}</Alert>}
            <div className={styles.actions}>
              <Button variant="outline" onClick={animatedClose} disabled={isLoading}>
                Отмена
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Отправляем…" : "Отправить"}
              </Button>
            </div>
          </form>
        )
      }
    </Modal>
  );
}
