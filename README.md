# The New Constitution

Public website: <https://newconstitution.pages.dev/>

## Overview

This Astro project publishes the draft and rationale for The New Constitution,
including a responsive homepage, structured long-form documents,
and share/discussion links.

## Tech Stack

- Astro 7
- SolidJS integration for interactive text morphing
- Tailwind CSS + daisyUI
- TypeScript (strict Astro config)

## Development

Install dependencies:

```bash
pnpm install
```

Run locally:

```bash
pnpm dev
```

Production build:

```bash
pnpm build
```

Preview production output:

```bash
pnpm preview
```

## Visitor globe

The front page globe highlights countries with a visitor in the last 30 days.
`functions/api/countries.ts` is a Cloudflare Pages Function that stores one row
per country (country code and date only) in a D1 database. Without the
database, the globe still renders but highlights nothing. `pnpm dev` and
`pnpm preview` do not run the function, so that is also what you see locally.

One-time setup:

1. Create the database and its table:

   ```bash
   npx wrangler d1 create new-constitution
   npx wrangler d1 execute new-constitution --remote --file functions/schema.sql
   ```

2. In the Cloudflare dashboard, open the Pages project's settings, add a D1
   binding named `DB` that points to `new-constitution`, and redeploy.

If you change what is stored, update `src/pages/privacy.astro` too.

## Content

Document content lives in the `documents` collection under `src/content/documents`:

- `draft.md`
- `rationale.md`

Collection schema is defined in `src/content.config.ts`.
