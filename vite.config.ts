import { defineConfig } from "vite";
import { reactRouter } from "@react-router/dev/vite";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("./src/", import.meta.url));
export default defineConfig({
  base: "/",
  plugins: [reactRouter()],
  resolve: { alias: { "@": source, "@constants": `${source}constants`, "@utils": `${source}utils`, "@i18n": `${source}i18n`, "@assets": `${source}assets` } },
  server: { host: "127.0.0.1", port: 5173 },
});
