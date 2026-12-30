import type { Config } from "@react-router/dev/config";
import contentIndex from "./src/generated/content-index.json";
import buildMode from "./src/generated/build-mode.json";

export default {
  appDirectory: "src/app",
  // 本地预览按请求读取最新内容，允许打开启动之后才新增的路径。生产环境只输出静态页面。
  ssr: buildMode.development,
  prerender: buildMode.development ? undefined : [...contentIndex.routes, "/404/"],
} satisfies Config;
