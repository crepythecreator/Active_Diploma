import { Navigate, Outlet, useLocation } from "react-router-dom";
import { selectSessionStatus } from "@/entities/session";
import { ROUTES } from "@/shared/config";
import { useAppSelector } from "@/shared/lib";
import { PageLoader } from "@/shared/ui";

/**
 * Пускает только вошедших. Гостя отправляет на вход и запоминает, куда он шёл (state.from) —
 * после входа вернём туда. Пока /auth/me не ответил — индикатор загрузки, без мигания формы входа.
 * Сессия истекла посреди работы (401) → статус guest → тот же редирект.
 */
export function ProtectedRoute() {
  const status = useAppSelector(selectSessionStatus);
  const location = useLocation();

  if (status === "unknown") return <PageLoader label="Проверяем вход" fullPage />;
  if (status === "guest") {
    const from = location.pathname + location.search + location.hash;
    return <Navigate to={ROUTES.login} state={{ from }} replace />;
  }
  return <Outlet />;
}
