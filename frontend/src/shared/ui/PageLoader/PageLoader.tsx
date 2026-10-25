import styles from "./PageLoader.module.css";

export interface PageLoaderProps {
  /** Подпись для скринридеров */
  label?: string;
  /** На весь экран — когда макета страницы ещё нет (например, пока проверяется вход) */
  fullPage?: boolean;
}

/**
 * Индикатор загрузки страницы. Появляется с задержкой 0,4 с — при быстром ответе
 * пользователь его не увидит и экран не мигнёт.
 */
export function PageLoader({ label = "Загрузка", fullPage = false }: PageLoaderProps) {
  return (
    <div className={[styles.loader, fullPage && styles.fullPage].filter(Boolean).join(" ")} role="status" aria-label={label}>
      <span className={styles.spinner} />
    </div>
  );
}
