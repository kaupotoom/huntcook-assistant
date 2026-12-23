import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import recipes from "../data/recipes.json";
import { DEFAULT_PROMPTS } from "../lib/defaults";
import { PrismaClient } from "../lib/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Runs on every start, so it must be safe to repeat.
async function main() {
  for (const recipe of recipes) {
    await db.recipe.upsert({
      where: { slug: recipe.slug },
      create: recipe,
      update: recipe,
    });
  }

  // Default prompts are added only to an empty table. Otherwise a prompt that
  // a user deleted would come back with every deployment.
  if ((await db.systemPrompt.count()) === 0) {
    await db.systemPrompt.createMany({ data: DEFAULT_PROMPTS });
  }

  console.log(`Seed done: ${recipes.length} recipes`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
