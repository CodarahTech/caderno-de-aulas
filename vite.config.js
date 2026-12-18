import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // No dev a API roda na 8081 (ou onde o API_ALVO apontar). Em produção o Caddy faz esse papel.
  server: { proxy: { "/api": process.env.API_ALVO || "http://127.0.0.1:8081" } },
  test: { include: ["testes/**/*.test.js"], testTimeout: 60000, hookTimeout: 60000 },
});
