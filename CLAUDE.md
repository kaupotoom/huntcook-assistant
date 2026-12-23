# Hunt&Cook recipe assistant

This project is a web app that runs on Railway, not on the developer's computer.

- The app is deployed on Railway automatically from the `main` branch of this GitHub repository.
- The database is a Railway PostgreSQL database. It is available only through the `DATABASE_URL`
  environment variable on Railway.
- Do not set up a local database or a local server on the developer's computer.
- Before every push, run `npm run build` to make sure that the app builds.
- After each finished task, commit and push to GitHub, so that Railway deploys the new version.
- Never write credentials in the code. `.env` stays out of Git.

@AGENTS.md
