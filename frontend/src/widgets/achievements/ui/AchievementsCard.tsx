import { Link } from "react-router-dom";
import { AchievementItem, type Achievement } from "@/entities/achievement";
import { ArrowRightIcon, Card } from "@/shared/ui";
import styles from "./AchievementsCard.module.css";

/** Столько последних полученных видно в профиле; остальные - на странице достижений */
const PREVIEW = 4;

export interface AchievementsCardProps {
  /** Полученные достижения; пусто - «Достижений ещё нет» */
  items: Achievement[];
  /** Сколько всего достижений можно получить - для «3 из 10»; не передано - счётчика нет */
  total?: number;
  /** Ссылка «Все достижения» */
  moreHref?: string;
  className?: string;
}

/** «Твои достижения»: последние полученные награды и ссылка на все */
export function AchievementsCard({ items, total, moreHref, className }: AchievementsCardProps) {
  const latest = [...items].sort((a, b) => (b.unlockedAt ?? "").localeCompare(a.unlockedAt ?? "")).slice(0, PREVIEW);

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
            {latest.map((a) => (
              <li key={a.id}>
                <AchievementItem achievement={a} />
              </li>
            ))}
          </ul>
        )}

        {moreHref && (
          <Link to={moreHref} className={styles.more}>
            {items.length === 0 ? "Какие достижения можно получить" : "Все достижения"}
            <ArrowRightIcon width={16} height={16} />
          </Link>
        )}
      </section>
    </Card>
  );
}
