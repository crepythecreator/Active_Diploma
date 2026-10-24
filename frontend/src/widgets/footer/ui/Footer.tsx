import { Link } from "react-router-dom";
import { ORGANIZATION_UNIT, ROUTES, SUPPORT_URL } from "@/shared/config";
import { ArrowUpRightIcon } from "@/shared/ui";
import styles from "./Footer.module.css";

/**
 * Подвал приложения. ПК: логотип | подпись по центру | «Нужна помощь?» + ссылка (высота 92px).
 * Телефон (≤640px): логотип и «Нужна помощь?», ниже ссылка, ниже подпись (высота 133px).
 */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <Link to={ROUTES.home} className={styles.logo}>
          РГУП <span className={styles.slash}>/</span> Актив
        </Link>

        <p className={styles.caption}>
          {ORGANIZATION_UNIT} · Студенческая жизнь, {year}
        </p>

        <span className={styles.help}>Нужна помощь?</span>

        <a className={styles.link} href={SUPPORT_URL} target="_blank" rel="noreferrer">
          Написать в студсовет
          <ArrowUpRightIcon width={10} height={10} />
        </a>
      </div>
    </footer>
  );
}
