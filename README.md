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

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Visitor analytics

A private page at `/admin/analytics` shows where visitors come from and what they open. The code is in `src/analytics/`. Everything is stored in Upstash Redis, so there are no migrations. Each day of visits is one list that Redis deletes 90 days after that day began, and say hi messages are in a separate hash.

### Set up, once

1. **Redis:** in the Vercel project, open Storage, create an Upstash Redis database on the free plan and connect it to the **Production** environment only. This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
2. **GitHub login:** on GitHub, open Settings, Developer settings, OAuth Apps, New OAuth App.
   - Homepage URL: `https://www.gaurav-thapa.com.np`
   - Authorization callback URL: `https://www.gaurav-thapa.com.np/api/auth/callback/github`
   - Then generate a client secret.
3. **Variables:** in Vercel, open Settings, Environment Variables, and add these for **Production**. `.env.example` explains each one.
   - `ANALYTICS_SECRET` and `NEXTAUTH_SECRET`: two different values from `openssl rand -base64 32`
   - `NEXTAUTH_URL`: `https://www.gaurav-thapa.com.np`
   - `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`: from step 2
   - `ADMIN_GITHUB_ID`: your GitHub number, from `https://api.github.com/users/YOUR_USERNAME`
4. **Deploy** after the variables are set. Changing one later needs a new deploy.

Visits are only recorded on the production site, never on localhost or previews. To open the portal locally, copy `.env.example` to `.env.local` and use a second OAuth app whose callback is `http://localhost:3000/api/auth/callback/github`.
