import { Outlet } from "react-router-dom";
import styles from "./AuthLayout.module.css";

/** Вход и регистрация: без шапки и подвала — только название сервиса и форма по центру экрана */
export function AuthLayout() {
  return (
    <main className={styles.layout}>
      <p className={styles.brand}>
        <span>РГУП</span>
        <span className={styles.slash} aria-hidden="true">
          /
        </span>
        <span>Актив</span>
      </p>
      <Outlet />
    </main>
  );
}
