import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { EventDto } from "@/entities/event";
import { eventEditPath, eventPath } from "@/shared/config";
import { copyText } from "@/shared/lib";
import { ArrowUpRightIcon, Button, ButtonLink, CheckIcon } from "@/shared/ui";
import styles from "./EventManagement.module.css";

export interface ManageCardProps {
  event: Pick<EventDto, "id" | "status" | "pendingChanges">;
}

/** «Управление событием»: редактирование, ссылка на событие, страница глазами студента */
export function ManageCard({ event }: ManageCardProps) {
  const [copied, setCopied] = useState<boolean | null>(null);
  useEffect(() => {
    if (copied === null) return;
    const timer = setTimeout(() => setCopied(null), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => setCopied(await copyText(`${window.location.origin}${eventPath(event.id)}`));

  return (
    <section className={styles.card} aria-labelledby="manage-title">
      <h2 id="manage-title" className={styles.cardTitle}>
        Управление событием
      </h2>
      {event.pendingChanges && (
        <p className={styles.pendingNote}>
          Есть неопубликованные изменения — студенты увидят их после «Сохранить изменения» в редакторе.
        </p>
      )}
      <div className={styles.manageActions}>
        {event.status !== "COMPLETED" && (
          <ButtonLink to={eventEditPath(event.id)} fullWidth>
            {event.status === "DRAFT" || event.pendingChanges ? "Продолжить редактирование" : "Редактировать событие"}
          </ButtonLink>
        )}
        {event.status !== "DRAFT" && (
          <>
            <Button
              variant="outline"
              fullWidth
              onClick={copy}
              rightIcon={copied ? <CheckIcon width={16} height={16} /> : <ArrowUpRightIcon />}
            >
              {copied === true ? "Ссылка скопирована" : copied === false ? "Не удалось скопировать" : "Скопировать ссылку на событие"}
            </Button>
            {/* Как видят студенты — в новой вкладке, без панели организатора */}
            <Link to={`${eventPath(event.id)}?view=student`} target="_blank" className={styles.textLink}>
              Открыть страницу в каталоге <ArrowUpRightIcon />
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
