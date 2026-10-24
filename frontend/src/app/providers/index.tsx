import type { ReactNode } from "react";
import { StoreProvider } from "./StoreProvider";

export { StoreProvider };

/** Все провайдеры приложения в одном месте; роутер подключается в App */
export function AppProviders({ children }: { children: ReactNode }) {
  return <StoreProvider>{children}</StoreProvider>;
}
