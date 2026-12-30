import { defineConfig, normalizePath } from "vite";
import { reactRouter } from "@react-router/dev/vite";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("./src/", import.meta.url));
export default defineConfig({
  base: "/",
  optimizeDeps: { include: ["@iconify/react/offline", "motion/react"] },
  plugins: [reactRouter(), {
    name: "markdown-preview",
    configureServer(server) {
      // 内容编译器在正文、索引与搜索数据都写完后才更新此标记。重新请求当前路由的静态数据。
      const ready = normalizePath(`${source}generated/build-mode.json`);
      server.watcher.on("change", file => {
        if (normalizePath(file) === ready) server.hot.send({ type: "full-reload" });
      });
    },
  }],
  resolve: { alias: { "@": source, "@constants": `${source}constants`, "@utils": `${source}utils`, "@i18n": `${source}i18n`, "@assets": `${source}assets` } },
  server: { host: "127.0.0.1", port: 5173 },
});
