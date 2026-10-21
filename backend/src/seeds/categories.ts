import { Category } from "../models/Category";
import { AppDataSource } from "../config/data-source";

// Направления мероприятий — фиксированный справочник
export const CATEGORIES = [
  "Наука",
  "Творчество",
  "Волонтерство",
  "Спорт",
  "Медиа",
  "Студенческое самоуправление",
  "Проектная деятельность",
  "Гражданско-правовая деятельность",
  "Духовно-нравственная деятельность",
  "Экология",
  "Международное сотрудничество",
  "Профориентация",
  "Туризм",
  "Патриотика",
];

export async function seedCategories() {
  // upsert по name: повторный запуск не создаёт дублей
  await AppDataSource.getRepository(Category).upsert(
    CATEGORIES.map((name) => ({ name })),
    ["name"],
  );
}
