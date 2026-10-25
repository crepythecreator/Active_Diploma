import type { ComponentType, SVGProps } from "react";
import { FlagIcon, FlameIcon, HeartHandIcon } from "@/shared/ui";
import type { Achievement, AchievementIcon } from "../../model/types";
import styles from "./AchievementItem.module.css";

const ICONS: Record<AchievementIcon, ComponentType<SVGProps<SVGSVGElement>>> = {
  heart: HeartHandIcon,
  flag: FlagIcon,
  flame: FlameIcon,
};

export interface AchievementItemProps {
  achievement: Achievement;
}

/** Достижение: иконка в круге, название и за что получено */
export function AchievementItem({ achievement }: AchievementItemProps) {
  const Icon = ICONS[achievement.icon];
  return (
    <div className={styles.item}>
      <span className={styles.icon}>
        <Icon />
      </span>
      <div className={styles.text}>
        <span className={styles.title}>{achievement.title}</span>
        <span className={styles.description}>{achievement.description}</span>
      </div>
    </div>
  );
}
