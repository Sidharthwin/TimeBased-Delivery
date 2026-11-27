import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react()],
    server: {
      proxy: {
        // Forward /api/* to the Express backend during development,
        // so the browser talks to one origin and no CORS setup is needed.
        "/api": {
          target: env.VITE_API_PROXY_TARGET || "http://localhost:5001",
          changeOrigin: true,
        },
      },
    },
  };
});
