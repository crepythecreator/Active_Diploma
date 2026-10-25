import { Skeleton } from "@/shared/ui";
import styles from "./EventCard.module.css";

/** Карточка-заглушка на время загрузки доски: та же раскладка и высота, что у EventCard */
export function EventCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} aria-hidden="true">
      <div className={styles.card}>
        <div className={styles.cover} />

        <div className={styles.body}>
          <Skeleton className={styles.tag} width={96} height={24} radius={12} />
          <Skeleton className={styles.title} width="70%" height={28} />
          <Skeleton className={styles.description} width="90%" height={16} />
          <div className={styles.details}>
            <Skeleton width={220} height={16} />
            <Skeleton width={180} height={16} />
          </div>
        </div>

        <div className={styles.aside}>
          <Skeleton width="100%" height={40} />
          <div className={styles.actions}>
            <Skeleton width="100%" height={44} radius={10} />
            <Skeleton width="100%" height={36} radius={10} />
          </div>
        </div>
      </div>
    </div>
  );
}
