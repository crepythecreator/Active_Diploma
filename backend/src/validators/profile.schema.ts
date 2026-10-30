import { z } from "zod";
import { password } from "./auth.schema";

/** PATCH /profile - любые из полей (и настройки уведомлений); лишние поля (email, логин, баллы) - ошибка */
export const updateProfileSchema = z.strictObject({
  firstName: z.string().trim().min(1, "Введите имя").max(100).optional(),
  lastName: z.string().trim().min(1, "Введите фамилию").max(100).optional(),
  studentProfile: z
    .strictObject({
      course: z.number().int().min(1, "Курс - от 1 до 6").max(6, "Курс - от 1 до 6").optional(),
      groupName: z.string().trim().min(1, "Введите группу").max(50).optional(),
    })
    .optional(),
  organizerProfile: z
    .strictObject({
      department: z.string().trim().min(1, "Укажите подразделение").max(255).optional(),
    })
    .optional(),
  // Разделы уведомлений (config/notificationTopics.ts): переданные меняются, остальные остаются как были
  notificationSettings: z
    .strictObject({
      messages: z.boolean().optional(),
      registrations: z.boolean().optional(),
      events: z.boolean().optional(),
    })
    .optional(),
});

/** POST /profile/password */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Введите текущий пароль"),
  newPassword: password,
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** PUT /profile/avatar: кадр приходит строкой JSON в multipart-поле crop */
export const avatarCropSchema = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  },
  z.strictObject({
    cx: z.number().min(0).max(1),
    cy: z.number().min(0).max(1),
    zoom: z.number().min(1).max(10),
  }),
);
