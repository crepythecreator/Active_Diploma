import { Link, useSearchParams } from "react-router-dom";
import type { EventDto, EventStatus } from "@/entities/event";
import { DownloadReportButton } from "@/features/event-report";
import { EventArticle } from "@/widgets/event-details";
import { EditableProgram, OrganizerEventAside } from "@/widgets/event-management";
import { EventResults } from "@/widgets/event-stats";
import { eventEditPath, ROUTES } from "@/shared/config";
import { formatEventDateTime } from "@/shared/lib";
import { ArrowUpRightIcon, PlusIcon } from "@/shared/ui";
import { EventPageLayout } from "./EventPageLayout";
import styles from "./EventPage.module.css";

const STATUS_LABEL: Record<EventStatus, string> = { DRAFT: "Черновик", ACTIVE: "Опубликовано", COMPLETED: "Завершено" };

/** Вкладки завершённого: итоги (по умолчанию) и страница, как её видели студенты */
const RESULTS_TABS = [
  { value: "results", label: "Итоги" },
  { value: "page", label: "Страница мероприятия" },
] as const;

/**
 * Своё событие организатора: то же описание, что видят студенты, программа с перестановкой пунктов,
 * справа - управление, регистрация, посещаемость и участники. На телефоне управление - первым.
 * Завершённое - с вкладками: «Итоги» (EventResults) и «Страница мероприятия».
 */
export function OrganizerEventView({ event }: { event: EventDto }) {
  const [params] = useSearchParams();
  const editable = event.status !== "COMPLETED";
  const scheduleHref = `${eventEditPath(event.id)}?step=3`;
  // Завершённое открывается итогами: цифры, графики и отметка посещения; ?tab=page - описание и управление
  const tab = editable ? null : params.get("tab") === "page" ? "page" : "results";

  const intro = tab && (
    <header className={styles.resultsIntro}>
      <h1 className={styles.resultsTitle}>{event.title}</h1>
      <p className={styles.resultsMeta}>
        {[formatEventDateTime(event.startsAt, event.endsAt), event.location].filter(Boolean).join(" · ")}
      </p>
      <div className={styles.resultsBar}>
        <nav className={styles.resultsTabs} aria-label="Разделы мероприятия">
          {RESULTS_TABS.map((t) => (
            <Link
              key={t.value}
              to={{ search: t.value === "results" ? "" : `?tab=${t.value}` }}
              replace
              className={styles.resultsTab}
              aria-current={t.value === tab ? "page" : undefined}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <DownloadReportButton event={event} />
      </div>
    </header>
  );

  const layout = {
    back: { to: ROUTES.organizerEvents, label: "Мои события" },
    eyebrow: "Вы - организатор",
    status: <span className={[styles.badge, styles[event.status]].join(" ")}>{STATUS_LABEL[event.status]}</span>,
    intro,
  };

  if (tab === "results") return <EventPageLayout {...layout} article={<EventResults event={event} />} />;

  return (
    <EventPageLayout
      {...layout}
      asideFirst
      article={
        <EventArticle
          event={event}
          showEmptyProgram={editable}
          // Перестановка на странице сразу публикуется - при черновике правок она бы его затёрла, порядок тогда - в редакторе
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
