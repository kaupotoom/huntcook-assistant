# Hunt&Cook recipe assistant

A chat web app that suggests game meat recipes, shopping lists and safe cooking temperatures.
Try it at https://huntcook-assistant-production.up.railway.app.
It was built with Claude Code for the course MMT5790 Tarkvaratehnoloogiad at TalTech.

**The AI is simulated.** No language model is called. The answers are put together from a small
recipe table with keyword rules (`lib/mock-ai.ts`), after a 1.5 second delay. The model names in the
menu only change the wording.

## What it does

- Chat history, new chat, clear chat and delete chat
- Model and system prompt menus, and a window for adding, editing and deleting prompts
- Temperature and Top-P sliders, saved for each chat
- File button that sends only the file name
- Everything is stored in PostgreSQL, so chats survive a reload and open on every device

There is no sign-in. Everyone who has the address sees and can delete the same chats.

## Technology

Next.js (App Router) and TypeScript, Tailwind CSS, Radix UI components in the shadcn/ui style,
Lucide icons, Prisma and PostgreSQL. It is hosted on Railway.

## Deployment

Railway builds and deploys the `main` branch automatically.

| Command | What it runs |
| --- | --- |
| `npm run build` | `prisma generate`, then `next build` |
| `npm start` | `prisma migrate deploy`, `prisma db seed`, then `next start` on `PORT` |
| `npm test` | Tests of the answer rules |

The only setting is `DATABASE_URL`. On Railway its value is `${{Postgres.DATABASE_URL}}`.

## Food safety sources

- Cooking temperatures: [USDA FSIS](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/meat/roasting-those-other-holiday-meats) and [Penn State Extension](https://extension.psu.edu/proper-processing-of-wild-game-and-fish)
- Trichinella testing of wild boar: [European Commission](https://food.ec.europa.eu/food-safety/biological-safety/food-borne-diseases-zoonoses/control-trichinella_en)
