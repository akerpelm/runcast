// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import react from "@astrojs/react";

import cloudflare from "@astrojs/cloudflare";

// https://astro.build/config
export default defineConfig({
  site: "https://shouldirun.today",
  integrations: [sitemap({ filter: (page) => !page.includes("/embed") }), react()],

  fonts: [
    {
      provider: fontProviders.google(),
      name: "Overpass",
      cssVariable: "--font-overpass",
      weights: ["400 900"],
      styles: ["normal"],
      subsets: ["latin"],
    },
  ],

  vite: {
    plugins: [tailwindcss()],
  },

  adapter: cloudflare(),
});
