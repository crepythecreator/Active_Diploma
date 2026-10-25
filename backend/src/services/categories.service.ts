import { AppDataSource } from "../config/data-source";
import { Category } from "../models/Category";

/** Справочник направлений (сид) по алфавиту */
export async function listCategories(): Promise<{ id: string; name: string }[]> {
  return AppDataSource.getRepository(Category).find({ select: { id: true, name: true }, order: { name: "ASC" } });
}
