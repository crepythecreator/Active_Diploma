import { plural } from "@/shared/lib";
import { SparkleIcon } from "@/shared/ui";
import styles from "./PointsReward.module.css";

export interface PointsRewardProps {
  points: number;
}

/** «+40 баллов актива» - сколько начислят за участие */
export function PointsReward({ points }: PointsRewardProps) {
  return (
    <div className={styles.reward}>
      <SparkleIcon className={styles.icon} />
      <div>
        <p className={styles.title}>
          +{points} {plural(points, ["балл", "балла", "баллов"])} актива
        </p>
        <p className={styles.caption}>После подтверждения участия организатором.</p>
      </div>
    </div>
  );
}
