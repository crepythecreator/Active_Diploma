import type { ActivistLevel } from "@/entities/user";
import { plural } from "@/shared/lib";
import { Card, ProgressBar, SparkleIcon } from "@/shared/ui";
import styles from "./ActivitySummary.module.css";

export interface ActivitySummaryProps {
  firstName: string;
  /** Посещённые мероприятия (подтверждённые организатором) */
  eventsCount: number;
  /** Часы участия по посещённым мероприятиям (считает сервер) */
  helpHours: number;
  points: number;
  /** Следующий уровень (StudentProfile.nextLevel); null — достигнут максимальный */
  nextLevel: ActivistLevel | null;
  /** Подпись внизу */
  caption?: string;
  className?: string;
}

const formatNumber = (n: number) => Math.round(n).toLocaleString("ru-RU");

/**
 * Итоги активности студента: мероприятия, часы, баллы и прогресс до следующего уровня.
 * Раскладка по ширине карточки (container query): на узкой цифры меньше.
 */
export function ActivitySummary({
  firstName,
  eventsCount,
  helpHours,
  points,
  nextLevel,
  caption = "За всё время · данные подтверждены студсоветом",
  className,
}: ActivitySummaryProps) {
  const started = eventsCount > 0;
  const left = nextLevel ? Math.max(0, nextLevel.minPoints - points) : 0;
  const hours = Math.round(helpHours);

  const stats = [
    { value: eventsCount, label: plural(eventsCount, ["мероприятие", "мероприятия", "мероприятий"]) },
    { value: hours, label: `${plural(hours, ["час", "часа", "часов"])} помощи` },
    { value: points, label: `${plural(points, ["балл", "балла", "баллов"])} актива` },
  ];

  const hint = !nextLevel
    ? "Это максимальный уровень — спасибо, что делаешь университет живым."
    : !started
      ? "Запишись на первое мероприятие — баллы начислят после подтверждения участия."
      : `Ещё ${formatNumber(left)} ${plural(left, ["балл", "балла", "баллов"])} — и новый уровень. Участвуй, помогай и пробуй новое.`;

  return (
    <Card className={[styles.root, className].filter(Boolean).join(" ")}>
      <section className={styles.content} aria-labelledby="activity-summary-title">
        <header className={styles.header}>
          <h2 id="activity-summary-title" className={styles.title}>
            {started ? `Хороший темп, ${firstName}!` : `Начнём, ${firstName}?`}
          </h2>
          <SparkleIcon className={styles.icon} />
        </header>

        <dl className={styles.stats}>
          {stats.map((s) => (
            <div key={s.label} className={styles.stat}>
              <dt className={styles.label}>{s.label}</dt>
              <dd className={styles.value}>{formatNumber(s.value)}</dd>
            </div>
          ))}
        </dl>

        <div className={styles.level}>
          <div className={styles.levelHeader}>
            <span className={styles.levelName}>{nextLevel ? `До уровня «${nextLevel.name}»` : "Максимальный уровень"}</span>
            {nextLevel && (
              <span className={styles.levelPoints}>
                {formatNumber(points)} / {formatNumber(nextLevel.minPoints)}
              </span>
            )}
          </div>
          <ProgressBar
            className={styles.bar}
            value={nextLevel ? (points / nextLevel.minPoints) * 100 : 100}
            aria-label={nextLevel ? `Прогресс до уровня «${nextLevel.name}»` : "Максимальный уровень"}
          />
          <p className={styles.hint}>{hint}</p>
        </div>

        <p className={styles.caption}>{caption}</p>
      </section>
    </Card>
  );
}
