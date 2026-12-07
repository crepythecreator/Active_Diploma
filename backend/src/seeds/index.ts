import { AppDataSource } from "../config/data-source";
import { seedCategories } from "./categories";
import { logInternalError } from "../middleware/error";

async function main() {
  await AppDataSource.initialize();
  try {
    await seedCategories();
    console.log("Seed: готово");
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch((e) => {
  logInternalError("Не удалось инициализировать справочник", e);
  process.exit(1);
});
