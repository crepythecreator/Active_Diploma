import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { APP_NAME, ROUTES, SUPPORT_URL } from "@/shared/config";
import { ArrowUpRightIcon } from "@/shared/ui";
import styles from "./Footer.module.css";

export function Footer({ reportAction }: { reportAction?: ReactNode }) {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <Link to={ROUTES.home} className={styles.logo}>
          {APP_NAME}
        </Link>

        <p className={styles.caption}>
          Студенческая жизнь, {year}
        </p>

        {(SUPPORT_URL || reportAction) && (
          <div className={styles.support}>
            {SUPPORT_URL && (
              <a className={styles.link} href={SUPPORT_URL} target="_blank" rel="noreferrer">
                Написать в студсовет
                <ArrowUpRightIcon width={10} height={10} />
              </a>
            )}
            {reportAction}
          </div>
        )}
      </div>
    </footer>
  );
}
