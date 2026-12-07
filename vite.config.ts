import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// A relative base keeps every asset URL valid whether the site is served from
// https://<user>.github.io/phosphene/ or from a custom domain root. The app
// uses hash routing, so no server rewrites are needed.
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    target: "es2022",
    // Monaco is loaded lazily and is large by nature.
    chunkSizeWarningLimit: 6000,
  },
});
