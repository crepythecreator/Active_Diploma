import { Outlet } from "react-router-dom";
import { useMeQuery } from "@/entities/session";

/** Корень всех маршрутов: проверяем сессию при старте (результат — в sessionSlice), дальше — нужный макет */
export function SessionRoot() {
  useMeQuery();
  return <Outlet />;
}
