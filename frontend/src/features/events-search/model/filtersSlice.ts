import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { EventsQuery } from "@/entities/event";

/**
 * Фильтры доски мероприятий. Живут в store, поэтому сохраняются при уходе со страницы и возвращении.
 * На сервер уходит только месяц (dateFrom/dateTo); поиск, категория и сортировка — на клиенте (filterEvents).
 */
const initialState: EventsQuery = {};

export const eventsFiltersSlice = createSlice({
  name: "eventsFilters",
  initialState,
  reducers: {
    filtersChanged: (state, action: PayloadAction<Partial<EventsQuery>>) => ({ ...state, ...action.payload }),
    filtersReset: () => initialState,
  },
  selectors: {
    selectEventsFilters: (state) => state,
    selectHasActiveFilters: (state) => Object.values(state).some((v) => v !== undefined && v !== ""),
  },
});

export const { filtersChanged, filtersReset } = eventsFiltersSlice.actions;
export const { selectEventsFilters, selectHasActiveFilters } = eventsFiltersSlice.selectors;
