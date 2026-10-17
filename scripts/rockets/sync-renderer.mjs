import { copyFile } from "node:fs/promises";
// 独立静态预览与 React Home 使用同一来源。发布前同步，不手改公开副本。
await copyFile(new URL("../../src/features/intro/flight/renderFlight.js", import.meta.url), new URL("../../public/rockets/flight-renderer.js", import.meta.url));
