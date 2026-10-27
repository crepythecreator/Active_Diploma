import { AchievementItem, type Achievement } from "@/entities/achievement";
import { Card } from "@/shared/ui";
import styles from "./AchievementsCard.module.css";

export interface AchievementsCardProps {
  /** Полученные достижения; пусто - «Достижений ещё нет» */
  items: Achievement[];
  /** Сколько всего достижений можно получить - для «3 из 8»; не передано - счётчика нет */
  total?: number;
  className?: string;
}

/** «Твои достижения»: список полученных наград */
export function AchievementsCard({ items, total, className }: AchievementsCardProps) {
  return (
    <Card className={className}>
      <section className={styles.content} aria-labelledby="achievements-title">
        <header className={styles.header}>
          <h2 id="achievements-title" className={styles.title}>
            Твои достижения
          </h2>
          {total !== undefined && (
            <span className={styles.counter}>
              {items.length} из {total}
            </span>
          )}
        </header>

        {items.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>Достижений ещё нет</p>
            <p className={styles.emptyText}>Участвуй в мероприятиях - первые награды появятся здесь.</p>
          </div>
        ) : (
          <ul className={styles.list}>
            {items.map((a) => (
              <li key={a.id}>
                <AchievementItem achievement={a} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </Card>
  );
}
