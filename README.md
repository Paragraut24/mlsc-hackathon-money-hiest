# Vault Protocol

A heist-themed hackathon website with a cinematic scrolling homepage, a pinboard timeline, challenge briefs, and team registration.

## Pages

- Homepage with bank, student hacker, and prize vault scenes
- Timeline with pinned milestone cards and scroll-driven camera movement
- Challenges, sponsors, contact, registration, and crew handbook

## Run locally

Use Node.js 22.13 or newer for the built-in SQLite support. The project has no external runtime dependencies.

```sh
git clone https://github.com/Paragraut24/mlsc-hackathon-money-hiest.git
cd mlsc-hackathon-money-hiest
npm start
```

Open http://127.0.0.1:3000. Set `PORT` and `HOST` to change the listening address.

Registration and contact submissions are stored locally in `.data/submissions.sqlite`. This directory is excluded from Git.

## Build and test

```sh
npm run build
npm test
```

The build generates deployment assets in `dist/`. The generated worker requires an R2 bucket bound as `BUCKET` to store form submissions.

## Customize

Edit the HTML, CSS, and browser JavaScript in `public/`. Shared challenge options and team sizes live in `public/event.mjs`. Artwork lives in `public/art/`. The local server is `server.mjs`, and form validation lives in `api.mjs`.

Event dates, prizes, venue details, and sponsors include placeholders. Review these before opening registration.

## License

Project code is available under the [MIT License](LICENSE). Bundled fonts retain their [SIL Open Font License](public/fonts/OFL.txt). Third-party names and trademarks remain the property of their respective owners.
