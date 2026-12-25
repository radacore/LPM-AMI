import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    port: 5175,
    strictPort: true,
    proxy: {
      "/api/auth": {
        target: "http://localhost:3020",
        changeOrigin: true,
      },
      "/internal": {
        target: "http://localhost:3020",
        changeOrigin: true,
      },
    },
  },
})
