import { Outlet } from "react-router-dom";
import { APP_NAME } from "@/shared/config";
import styles from "./AuthLayout.module.css";

/** Вход и регистрация: без шапки и подвала - только название сервиса и форма по центру экрана */
export function AuthLayout() {
  return (
    <main className={styles.layout}>
      <p className={styles.brand}>{APP_NAME}</p>
      <Outlet />
    </main>
  );
}
