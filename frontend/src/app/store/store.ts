import { combineSlices, configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { sessionSlice } from "@/entities/session";
import { eventsFiltersSlice } from "@/features/events-search";
import { baseApi } from "@/shared/api";

const rootReducer = combineSlices(baseApi, sessionSlice, eventsFiltersSlice);

export const makeStore = (preloadedState?: Partial<ReturnType<typeof rootReducer>>) => {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  // refetchOnFocus / refetchOnReconnect
  setupListeners(store.dispatch);
  return store;
};

export const store = makeStore();

declare global {
  /** Состояние всего приложения; объявлено глобально, чтобы shared/lib не импортировал app */
  type RootState = ReturnType<typeof rootReducer>;
  type AppDispatch = ReturnType<typeof makeStore>["dispatch"];
}
