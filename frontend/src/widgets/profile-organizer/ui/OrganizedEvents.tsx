import { Link } from "react-router-dom";
import { useGetMyEventsQuery, type OrganizerEventDto } from "@/entities/event";
import { eventPath, ROUTES } from "@/shared/config";
import { formatDayMonth, plural } from "@/shared/lib";
import { Alert, ArrowUpRightIcon, Button, Skeleton } from "@/shared/ui";
import styles from "./OrganizedEvents.module.css";

/** Сколько проведённых видно в профиле; остальные - в «Моих событиях» */
const PREVIEW = 5;

export interface OrganizedEventsProps {
  className?: string;
}

/** «Пришли 21 из 30 · явка 70%» */
function attendanceLine(e: OrganizerEventDto): string {
  const attended = e.attendedCount ?? 0;
  if (e.registeredCount === 0) return "Никто не записался";
  return `Пришли ${attended} из ${e.registeredCount} · явка ${Math.round((attended / e.registeredCount) * 100)}%`;
}

/**
 * «Проведено тобой» в профиле организатора: завершённые мероприятия, новые сверху, с явкой
 * и кнопкой «Отчёт» - она открывает итоги (страница своего завершённого мероприятия).
 */
export function OrganizedEvents({ className }: OrganizedEventsProps) {
  const { data: completed = [], isLoading, isError, refetch } = useGetMyEventsQuery("COMPLETED");
  // Голосования - не мероприятия: явки у них нет, итоги - в «Моих событиях»
  const data = completed.filter((e) => e.type !== "POLL");
  const attendedTotal = data.reduce((sum, e) => sum + (e.attendedCount ?? 0), 0);
  const shown = data.slice(0, PREVIEW);

  return (
    <section className={[styles.root, className].filter(Boolean).join(" ")} aria-labelledby="organized-title">
      <header className={styles.header}>
        <h2 id="organized-title" className={styles.title}>
          Проведено тобой
        </h2>
        {data.length > 0 && (
          <span className={styles.total}>
            {data.length} {plural(data.length, ["мероприятие", "мероприятия", "мероприятий"])} · пришли {attendedTotal}{" "}
            {plural(attendedTotal, ["человек", "человека", "человек"])}
          </span>
        )}
      </header>

      <div className={styles.card}>
        {isLoading ? (
          <div className={styles.state} aria-busy="true" aria-label="Загружаем мероприятия">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={56} radius={10} />
            ))}
          </div>
        ) : isError ? (
          <div className={styles.state}>
            <Alert>
              Не удалось загрузить мероприятия.{" "}
              <Button variant="text" onClick={() => refetch()}>
                Повторить
              </Button>
            </Alert>
          </div>
        ) : data.length === 0 ? (
          <p className={styles.empty}>
            Здесь появятся проведённые мероприятия с отчётами: сколько пришло, явка по курсам и группам.
          </p>
        ) : (
          <ul className={styles.list}>
            {shown.map((e) => (
              <li key={e.id} className={styles.row}>
                <span className={styles.date}>{e.startsAt ? formatDayMonth(e.startsAt) : "-"}</span>
                <div className={styles.body}>
                  <span className={styles.name}>{e.title}</span>
                  <span className={styles.meta}>
                    {e.category.name} · {attendanceLine(e)}
                  </span>
                </div>
                <Link to={eventPath(e.id)} className={styles.report} aria-label={`Отчёт: ${e.title}`}>
                  Отчёт
                  <ArrowUpRightIcon />
                </Link>
              </li>
            ))}
          </ul>
        )}

        {data.length > PREVIEW && (
          <Link to={ROUTES.organizerEvents} className={styles.more}>
            Все проведённые · {data.length}
          </Link>
        )}
      </div>
    </section>
  );
}
