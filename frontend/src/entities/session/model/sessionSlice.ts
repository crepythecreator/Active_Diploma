import { createSlice } from "@reduxjs/toolkit";
import { unauthorized } from "@/shared/api";
import { sessionApi } from "../api/sessionApi";
import type { Role, SessionUser } from "./types";

interface SessionState {
  user: SessionUser | null;
  /** unknown - ещё не проверяли /auth/me; guest - не вошёл */
  status: "unknown" | "authenticated" | "guest";
}

const initialState: SessionState = { user: null, status: "unknown" };

export const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(unauthorized, (state) => {
        state.user = null;
        state.status = "guest";
      })
      .addMatcher(sessionApi.endpoints.me.matchRejected, (state) => {
        // При повторной проверке сессию сбрасывает только ответ 401 (unauthorized).
        if (state.status === "authenticated") return;
        state.user = null;
        state.status = "guest";
      })
      .addMatcher(sessionApi.endpoints.logout.matchFulfilled, (state) => {
        state.user = null;
        state.status = "guest";
      })
      .addMatcher(
        (action) =>
          sessionApi.endpoints.me.matchFulfilled(action) ||
          sessionApi.endpoints.login.matchFulfilled(action) ||
          sessionApi.endpoints.register.matchFulfilled(action),
        (state, action) => {
          state.user = action.payload;
          state.status = "authenticated";
        },
      );
  },
  selectors: {
    selectSessionUser: (state) => state.user,
    selectSessionStatus: (state) => state.status,
    selectIsAuthenticated: (state) => state.status === "authenticated",
    selectHasRole: (state, role: Role) => state.user?.roles.includes(role) ?? false,
  },
});

export const { selectSessionUser, selectSessionStatus, selectIsAuthenticated, selectHasRole } = sessionSlice.selectors;
