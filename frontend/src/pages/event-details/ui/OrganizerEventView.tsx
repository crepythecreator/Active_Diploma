import { Link } from "react-router-dom";
import type { EventDto, EventStatus } from "@/entities/event";
import { EventArticle } from "@/widgets/event-details";
import { EditableProgram, OrganizerEventAside } from "@/widgets/event-management";
import { eventEditPath, ROUTES } from "@/shared/config";
import { ArrowUpRightIcon, PlusIcon } from "@/shared/ui";
import { EventPageLayout } from "./EventPageLayout";
import styles from "./EventPage.module.css";

const STATUS_LABEL: Record<EventStatus, string> = { DRAFT: "Черновик", ACTIVE: "Опубликовано", COMPLETED: "Завершено" };

/**
 * Своё событие организатора: то же описание, что видят студенты, программа с перестановкой пунктов,
 * справа — управление, регистрация, посещаемость и участники. На телефоне управление — первым.
 */
export function OrganizerEventView({ event }: { event: EventDto }) {
  const editable = event.status !== "COMPLETED";
  const scheduleHref = `${eventEditPath(event.id)}?step=3`;

  return (
    <EventPageLayout
      back={{ to: ROUTES.organizerEvents, label: "Мои события" }}
      eyebrow="Вы — организатор"
      status={<span className={[styles.badge, styles[event.status]].join(" ")}>{STATUS_LABEL[event.status]}</span>}
      asideFirst
      article={
        <EventArticle
          event={event}
          showEmptyProgram={editable}
          // Перестановка на странице сразу публикуется — при черновике правок она бы его затёрла, порядок тогда — в редакторе
          program={
            editable && !event.pendingChanges && (event.program?.length ?? 0) > 1 ? <EditableProgram event={event} /> : undefined
          }
          programActions={
            editable && (
              <>
                <Link to={scheduleHref} className={styles.programAction}>
                  <PlusIcon /> Добавить пункт
                </Link>
                <Link to={scheduleHref} className={styles.programAction}>
                  Изменить расписание <ArrowUpRightIcon />
                </Link>
              </>
            )
          }
        />
      }
      aside={<OrganizerEventAside event={event} />}
    />
  );
}
