import type { Profile } from "./types";

export type Role = Profile["roles"][number];

/** Пользователь в списке администратора (GET /admin/users) */
export interface AdminUser {
  id: string;
  email: string;
  login: string;
  firstName: string;
  lastName: string;
  roles: Role[];
  isBlocked: boolean;
  avatarUrl: string | null;
  createdAt: string;
  studentProfile: { course: number; groupName: string; points: number } | null;
  organizerProfile: { department: string } | null;
}

export interface AdminUsersPage {
  items: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
}

// type, а не interface: параметры запроса axios - Record<string, unknown>
export type AdminUsersQuery = {
  q?: string;
  role?: Role;
  page?: number;
};

/** PATCH /admin/users/:id - любые из полей */
export interface AdminUserUpdate {
  roles?: Role[];
  isBlocked?: boolean;
  department?: string;
}

export const ROLE_LABEL: Record<Role, string> = { STUDENT: "Студент", ORGANIZER: "Организатор", ADMIN: "Администратор" };
