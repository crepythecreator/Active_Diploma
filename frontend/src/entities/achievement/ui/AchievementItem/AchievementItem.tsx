import { formatDayMonthLong } from "@/shared/lib";
import type { Achievement } from "../../model/types";
import { ACHIEVEMENT_ICONS } from "../achievementIcons";
import styles from "./AchievementItem.module.css";

export interface AchievementItemProps {
  achievement: Achievement;
}

/** Полученное достижение строкой (профиль): иконка в круге, название и когда получено */
export function AchievementItem({ achievement }: AchievementItemProps) {
  const Icon = ACHIEVEMENT_ICONS[achievement.icon];
  return (
    <div className={styles.item}>
      <span className={styles.icon}>
        <Icon width={20} height={20} />
      </span>
      <div className={styles.text}>
        <span className={styles.title}>{achievement.title}</span>
        <span className={styles.description}>
          {achievement.unlockedAt ? `Получено ${formatDayMonthLong(achievement.unlockedAt)}` : achievement.description}
        </span>
      </div>
    </div>
  );
}
