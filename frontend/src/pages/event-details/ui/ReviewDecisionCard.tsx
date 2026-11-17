import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useReviewEventMutation, type EventDto } from "@/entities/event";
import { getErrorMessage } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { Alert, Button, Textarea } from "@/shared/ui";
import styles from "./ReviewDecisionCard.module.css";

/** Решение ответственного: одобрение разрешает владельцу публикацию, отклонение требует причины. */
export function ReviewDecisionCard({ event }: { event: EventDto }) {
  const navigate = useNavigate();
  const [review, state] = useReviewEventMutation();
  const [comment, setComment] = useState("");
  const [rejecting, setRejecting] = useState(false);

  const decide = async (decision: "APPROVE" | "REJECT") => {
    if (decision === "APPROVE" && !window.confirm("Одобрить мероприятие и разрешить владельцу публикацию?")) return;
    try {
      await review({ id: event.id, decision, comment: comment.trim() || undefined }).unwrap();
      navigate(ROUTES.organizerReviews, { replace: true });
    } catch {
      // Ошибка показана ниже.
    }
  };

  return (
    <section className={styles.card} aria-labelledby="review-decision-title">
      <p className={styles.eyebrow}>Ответственный за направление</p>
      <h2 id="review-decision-title" className={styles.title}>Решение по публикации</h2>
      <p className={styles.note}>Проверьте описание, даты, место, условия и оформление. После одобрения событие опубликует сам владелец.</p>

      {rejecting && (
        <Textarea
          label="Что нужно исправить"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          rows={5}
          maxLength={2000}
          required
        />
      )}

      {state.error && <Alert>{getErrorMessage(state.error, {}, "Не удалось сохранить решение.")}</Alert>}

      <div className={styles.actions}>
        <Button fullWidth onClick={() => void decide("APPROVE")} disabled={state.isLoading}>
          {state.isLoading ? "Сохраняем…" : "Одобрить"}
        </Button>
        {rejecting ? (
          <>
            <Button
              variant="outline"
              fullWidth
              onClick={() => void decide("REJECT")}
              disabled={state.isLoading || !comment.trim()}
            >
              Отклонить с комментарием
            </Button>
            <Button variant="text" fullWidth onClick={() => setRejecting(false)} disabled={state.isLoading}>Отмена</Button>
          </>
        ) : (
          <Button variant="outline" fullWidth onClick={() => setRejecting(true)} disabled={state.isLoading}>
            Вернуть на доработку
          </Button>
        )}
      </div>
    </section>
  );
}
