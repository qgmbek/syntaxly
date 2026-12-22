This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Brand fonts

`npm run dev` and `npm run build` first run `scripts/sync-brand-fonts.mjs`.
The script reads the language typography from MongoDB, downloads available
Google Fonts as Latin WOFF2 files, and caches them in `public/brand-fonts`.
The generated stylesheet declares the faces with `font-display: swap`.
Browsers request font files only when text uses the corresponding face.

For fonts unavailable on Google Fonts, provide licensed WOFF2 URLs through
the `BRAND_FONT_SOURCES` environment variable. For example

```dotenv
BRAND_FONT_SOURCES='{"Neutraface":"https://your-font-host.example/neutraface-bold.woff2"}'
```

Use URLs that permit downloading and self-hosting. Each URL should match the
weight and style recorded for that family. Unavailable fonts are reported
during the sync. React, Java, and Python use Inter, Arimo, and Monda
respectively when their named fonts are unavailable. These are approximate
substitutes. Licensed sources take precedence. Other unavailable fonts use
the default title font. The cache is generated locally
and excluded from Git. Run the npm scripts so the sync runs before Next.js.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
