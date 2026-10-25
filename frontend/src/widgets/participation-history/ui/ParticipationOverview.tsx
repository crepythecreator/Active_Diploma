import { useState } from "react";
import type { ParticipationItem } from "@/entities/registration";
import { isSameSemester, plural, semesterOf } from "@/shared/lib";
import { ParticipationHistory } from "./ParticipationHistory";
import styles from "./ParticipationOverview.module.css";

export interface ParticipationOverviewProps {
  /** Прошедшие участия (подтверждённые и ждущие отметки) */
  items: ParticipationItem[];
  /** «Сейчас» — от него считается текущий семестр и год */
  now?: Date;
  className?: string;
}

type Period = "semester" | "year";

/**
 * История участия с выбором периода: текущий семестр или текущий год.
 * В заголовке — сколько всего мероприятий за всё время.
 */
export function ParticipationOverview({ items, now = new Date(), className }: ParticipationOverviewProps) {
  const [period, setPeriod] = useState<Period>("semester");
  const semester = semesterOf(now);
  const year = now.getFullYear();

  const shown = items.filter((item) =>
    period === "semester" ? isSameSemester(semesterOf(item.date), semester) : new Date(item.date).getFullYear() === year,
  );

  const options: { value: Period; label: string }[] = [
    { value: "semester", label: semester.label },
    { value: "year", label: String(year) },
  ];

  return (
    <section className={[styles.root, className].filter(Boolean).join(" ")} aria-labelledby="participation-title">
      <div className={styles.layout}>
        <header className={styles.header}>
          <h2 id="participation-title" className={styles.title}>
            Твой след в университете
          </h2>
          <span className={styles.total}>
            {items.length} {plural(items.length, ["мероприятие", "мероприятия", "мероприятий"])} за всё время
          </span>
        </header>

        <div className={styles.periods} role="group" aria-label="Период">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              className={[styles.period, period === o.value && styles.periodActive].filter(Boolean).join(" ")}
              aria-pressed={period === o.value}
              onClick={() => setPeriod(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>

        <ParticipationHistory
          // Новый период — список заново свёрнут
          key={period}
          items={shown}
          emptyText={period === "semester" ? "В этом семестре мероприятий пока не было" : "В этом году мероприятий пока не было"}
        />
      </div>
    </section>
  );
}
