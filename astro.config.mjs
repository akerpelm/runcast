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
      name: "Geologica",
      cssVariable: "--font-geologica",
      weights: ["300 800"],
      styles: ["normal"],
      subsets: ["latin"],
    },
  ],

  vite: {
    plugins: [tailwindcss()],
  },

  adapter: cloudflare(),
});
