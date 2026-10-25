import { Navigate, Outlet, useLocation } from "react-router-dom";
import { selectSessionStatus } from "@/entities/session";
import { getRedirectFrom, ROUTES } from "@/shared/config";
import { useAppSelector } from "@/shared/lib";
import { PageLoader } from "@/shared/ui";

/**
 * Вход и регистрация — только для гостей. Вошедшего (в том числе сразу после входа)
 * отправляет туда, откуда его привёл ProtectedRoute, иначе — на главную.
 */
export function GuestRoute() {
  const status = useAppSelector(selectSessionStatus);
  const location = useLocation();

  if (status === "unknown") return <PageLoader label="Проверяем вход" fullPage />;
  if (status === "authenticated") return <Navigate to={getRedirectFrom(location.state) ?? ROUTES.home} replace />;
  return <Outlet />;
}
