import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// A playground served on the loopback address only. It is a separate app from Studio and shares nothing with it.
export default defineConfig({
  plugins: [react()],
  server: { host: "127.0.0.1", port: 5173 },
});
