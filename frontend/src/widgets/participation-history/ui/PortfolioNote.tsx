import { ArrowUpRightIcon, CheckCircleIcon } from "@/shared/ui";
import styles from "./PortfolioNote.module.css";

export interface PortfolioNoteProps {
  /** Скачать портфолио; не передано — кнопка неактивна (выгрузки пока нет) */
  onDownload?: () => void;
  className?: string;
}

/** «Каждое участие имеет значение» и «Скачать портфолио»: на ПК — строка со ссылкой, на узком — кнопка во всю ширину */
export function PortfolioNote({ onDownload, className }: PortfolioNoteProps) {
  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")}>
      <div className={styles.layout}>
        <CheckCircleIcon className={styles.icon} />
        <div className={styles.text}>
          <p className={styles.title}>Каждое участие имеет значение</p>
          <p className={styles.description}>Подтверждённые события попадут в твоё портфолио активиста.</p>
        </div>
        <button
          type="button"
          className={styles.download}
          onClick={onDownload}
          disabled={!onDownload}
          title={onDownload ? undefined : "Скоро будет доступно"}
        >
          Скачать портфолио
          <ArrowUpRightIcon />
        </button>
      </div>
    </div>
  );
}
