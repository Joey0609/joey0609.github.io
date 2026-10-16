import type { Config } from "@react-router/dev/config";
import contentIndex from "./src/generated/content-index.json";

export default {
  appDirectory: "src/app",
  ssr: false,
  // 显式导入内容索引，让开发服务跟踪依赖并在新增页面后刷新预渲染清单。
  async prerender() { return [...contentIndex.routes, "/404/"]; },
} satisfies Config;
