import { Skeleton } from "@/shared/ui";
import coverStyles from "./EventCover.module.css";
import panelStyles from "./RegistrationPanel.module.css";
import styles from "./EventDetails.module.css";

/** Заглушка подробностей на время загрузки: обложка, заголовок, описание и панель записи на своих местах */
export function EventDetailsSkeleton({ className }: { className?: string }) {
  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} aria-busy="true" aria-label="Загружаем мероприятие">
      <div className={styles.layout}>
        <div className={coverStyles.cover}>
          <div className={coverStyles.image} />
        </div>

        <div className={styles.content}>
          <Skeleton className={styles.title} width="65%" height={40} />
          <div className={styles.skeletonFacts}>
            <Skeleton width={180} height={38} />
            <Skeleton width={180} height={38} />
            <Skeleton width={140} height={38} />
          </div>

          <div className={styles.columns}>
            <div className={styles.main}>
              <div className={styles.skeletonText}>
                <Skeleton width="45%" height={24} />
                <Skeleton />
                <Skeleton />
                <Skeleton width="80%" />
              </div>
              <div className={styles.skeletonText}>
                <Skeleton width="30%" height={24} />
                <Skeleton />
                <Skeleton width="60%" />
              </div>
            </div>

            <div className={[styles.panel, panelStyles.panel].join(" ")}>
              <div className={styles.skeletonText}>
                <Skeleton width="60%" height={20} />
                <Skeleton height={40} />
                <Skeleton height={44} radius={10} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
