import { formatDayMonthLong } from "@/shared/lib";
import type { Achievement } from "../../model/types";
import { ACHIEVEMENT_ICONS } from "../achievementIcons";
import styles from "./AchievementBadge.module.css";

export interface AchievementBadgeProps {
  achievement: Achievement;
  className?: string;
}

/**
 * Достижение карточкой-медалью (страница «Достижения»): полученное - цветное с датой, не полученное - серое
 * с прогрессом «3 из 5», секретное - с замком и без условия.
 */
export function AchievementBadge({ achievement: a, className }: AchievementBadgeProps) {
  const Icon = ACHIEVEMENT_ICONS[a.icon];
  const secret = a.icon === "secret";
  const state = a.unlocked ? styles.unlocked : secret ? styles.secret : styles.locked;
  const percent = a.target > 0 ? Math.round((a.progress / a.target) * 100) : 0;

  return (
    <article className={[styles.badge, state, className].filter(Boolean).join(" ")}>
      <span className={styles.medal} aria-hidden="true">
        <Icon width={30} height={30} />
      </span>
      <div className={styles.body}>
        {a.hidden && a.unlocked && <span className={styles.tag}>Секретное</span>}
        <h3 className={styles.title}>{a.title}</h3>
        <p className={styles.description}>{a.description}</p>
      </div>
      {a.unlocked ? (
        <p className={styles.footer}>
          <span className={styles.done}>Получено</span> {a.unlockedAt && formatDayMonthLong(a.unlockedAt)}
        </p>
      ) : secret ? (
        <p className={styles.footer}>Откроется неожиданно</p>
      ) : (
        <div className={styles.progress}>
          <span
            className={styles.track}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={a.target}
            aria-valuenow={a.progress}
            aria-label={`${a.title}: ${a.progress} из ${a.target}`}
          >
            <span className={styles.fill} style={{ width: `${percent}%` }} />
          </span>
          <span className={styles.count}>
            {a.progress} из {a.target}
          </span>
        </div>
      )}
    </article>
  );
}
