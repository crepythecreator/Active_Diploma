import { AppDataSource } from "../config/data-source";
import { seedCategories } from "./categories";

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
  console.error(e);
  process.exit(1);
});
