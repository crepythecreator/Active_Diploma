import { AppDataSource } from "../config/data-source";
import { seedTags } from "./tags";

async function main() {
  await AppDataSource.initialize();
  try {
    await seedTags();
    console.log("Seed: готово");
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
