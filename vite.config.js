import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Keep Vite 7's browser baseline for the app and standalone prerender scripts.
export const browserTargets = ["chrome107", "edge107", "firefox104", "safari16"];

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://127.0.0.1:3000"
    }
  },
  build: {
    target: browserTargets,
    manifest: true,
    outDir: "dist",
    emptyOutDir: true
  }
});
