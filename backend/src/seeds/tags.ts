import { Tag } from "../models/Tag";
import { AppDataSource } from "../config/data-source";

// Направления мероприятий — фиксированный справочник
export const TAGS = [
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

export async function seedTags() {
  // upsert по name: повторный запуск не создаёт дублей
  await AppDataSource.getRepository(Tag).upsert(
    TAGS.map((name) => ({ name })),
    ["name"],
  );
}
