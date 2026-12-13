// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // No base path — Cloudflare Pages serves from root
  base: undefined,
  vite: {
    server: {
      // Dev-Server auch über den Cloudflare-Tunnel erreichbar (city.wwfp.global + trycloudflare)
      allowedHosts: true,
    },
    preview: {
      // Preview (Port 4173) über beliebige trycloudflare-/VNC-Hosts erreichbar
      allowedHosts: true,
    },
  },
});