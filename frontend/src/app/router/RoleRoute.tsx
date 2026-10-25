import { Outlet } from "react-router-dom";
import { selectSessionUser, type Role } from "@/entities/session";
import { ForbiddenPage } from "@/pages/forbidden";
import { useAppSelector } from "@/shared/lib";

const AUDIENCE: Record<Role, string> = {
  STUDENT: "студентам",
  ORGANIZER: "организаторам",
  ADMIN: "администраторам",
};

export interface RoleRouteProps {
  /** Достаточно любой из ролей: ["ORGANIZER"], ["ORGANIZER", "ADMIN"] */
  roles: Role[];
}

/**
 * Пускает пользователей с одной из ролей; остальным — «Нет доступа» (адрес не меняется).
 * Ставится внутри ProtectedRoute: вход уже проверен. Это только интерфейс — права проверяет сервер (middleware roles).
 */
export function RoleRoute({ roles }: RoleRouteProps) {
  const user = useAppSelector(selectSessionUser);
  const allowed = user?.roles.some((role) => roles.includes(role)) ?? false;

  if (!allowed) {
    const audience = roles.map((r) => AUDIENCE[r]).join(" и ");
    return <ForbiddenPage reason={`Раздел доступен только ${audience}.`} />;
  }
  return <Outlet />;
}
