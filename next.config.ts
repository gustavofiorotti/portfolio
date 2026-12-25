import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Static export: `next build` writes plain HTML/CSS/JS to out/, which Vercel serves.
// PT lives at "/" and EN at "/en" through two root layouts, so no proxy/rewrite is needed.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  // the frame meter (?debug=1, components/mascot/meter.ts) and the ways into the game by address
  // (?jogo, game/ui/game-open.ts) stay out of the production site
  env: { BOBBY_METER: process.env.VERCEL_ENV === "production" ? "" : "1" },
  // one 404 page for both root layouts (app/global-not-found.tsx)
  experimental: { globalNotFound: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);
