import { useId, useState, type FormEvent } from "react";
import { useReportProblemMutation } from "@/entities/notification";
import { getErrorMessage, getFieldErrors } from "@/shared/api";
import { Alert, Button, Modal, Textarea } from "@/shared/ui";
import styles from "./ReportProblemButton.module.css";

const MESSAGE_MAX = 1000;

export function ReportProblemButton() {
  const fieldId = useId();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();
  const [reportProblem, { isLoading }] = useReportProblemMutation();

  const close = () => {
    setOpen(false);
    setSent(false);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = message.trim();
    if (!text || isLoading) return;

    setError(undefined);
    try {
      await reportProblem({ message: text }).unwrap();
      setMessage("");
      setSent(true);
    } catch (failure) {
      setError(getFieldErrors(failure).message ?? getErrorMessage(failure, {}, "Не удалось отправить сообщение. Попробуйте ещё раз."));
    }
  };

  return (
    <>
      <Button variant="text" className={styles.trigger} onClick={() => setOpen(true)}>
        Сообщить о проблеме
      </Button>
      <Modal open={open} onClose={close} label="Сообщить о проблеме" width={500}>
        {(animatedClose) => sent ? (
          <div className={styles.body}>
            <h2 className={styles.title} role="status">Сообщение отправлено</h2>
            <p className={styles.lead}>Оно появится у администраторов в уведомлениях.</p>
            <Button onClick={animatedClose}>Готово</Button>
          </div>
        ) : (
          <form className={styles.body} onSubmit={submit}>
            <h2 className={styles.title}>Сообщить о проблеме</h2>
            <p className={styles.lead}>Опишите, что произошло и на какой странице.</p>
            <Textarea
              id={fieldId}
              label="Описание проблемы"
              required
              rows={5}
              maxLength={MESSAGE_MAX}
              hint={`${message.length} / ${MESSAGE_MAX}`}
              value={message}
              disabled={isLoading}
              onChange={(event) => {
                setMessage(event.target.value);
                setError(undefined);
              }}
            />
            {error && <Alert>{error}</Alert>}
            <div className={styles.actions}>
              <Button variant="outline" onClick={animatedClose}>Закрыть</Button>
              <Button type="submit" disabled={!message.trim() || isLoading}>
                {isLoading ? "Отправляем…" : "Отправить"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
