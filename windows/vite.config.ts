import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  // NOVA assets and original synthesized sounds are served from public/.
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: "127.0.0.1",
    // Cargo writes and locks files under target/ while Vite starts; watching them
    // crashes Vite on Windows with EBUSY. Tauri watches src-tauri/ itself.
    watch: { ignored: ["**/target/**", "**/src-tauri/**"] },
    // Mochi's room uses the Mac's pictures and logos where they are, as the
    // sounds above: the dev server may read them; the build copies them.
    fs: { allow: [".", resolve(__dirname, "../NotchBuddy/Assets.xcassets/Room")] },
  },
  envPrefix: ["VITE_", "TAURI_ENV_"],
  build: {
    target: "chrome110",
    minify: "esbuild",
    sourcemap: false,
    emptyOutDir: true,
    rollupOptions: {
      input: {
        island: resolve(__dirname, "index.html"),
        settings: resolve(__dirname, "settings.html"),
        notebook: resolve(__dirname, "notebook.html"),
        mochi: resolve(__dirname, "mochi.html"),
        pill: resolve(__dirname, "pill.html"),
      },
      output: {
        // The interface's strings in every language (src/i18n/*.json) make a
        // chunk of their own, kept apart from the code that changes more often.
        manualChunks: (id) => (/[\\/]src[\\/]i18n[\\/][^\\/]+\.json$/.test(id) ? "i18n" : undefined),
      },
    },
    // That chunk is about 0.8 MB and loaded from disk, never downloaded: the
    // default 500 kB warning is meant for web pages.
    chunkSizeWarningLimit: 1200,
  },
});
