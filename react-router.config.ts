import type { Config } from "@react-router/dev/config";
import fs from "node:fs";

const index = JSON.parse(fs.readFileSync("src/generated/content-index.json", "utf8"));
export default {
  appDirectory: "src/app",
  ssr: false,
  async prerender() { return [...index.routes, "/404/"]; },
} satisfies Config;
