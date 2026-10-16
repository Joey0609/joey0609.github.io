import { watch } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const buildScript = path.join(projectRoot, "scripts", "content", "build.ts");
const children = new Set();
const changeSignatures = new Map();

let watcher;
let debounceTimer;
let buildRunning = false;
let buildDirty = false;
let serverStarted = false;
let stopping = false;

function startChild(command, args) {
	const child = spawn(command, args, {
		cwd: projectRoot,
		stdio: "inherit",
		windowsHide: true,
	});
	children.add(child);
	return child;
}

function buildContent() {
	return new Promise((resolve) => {
		const child = startChild(process.execPath, ["--import", "tsx", buildScript, "--dev"]);
		let finished = false;
		const finish = (success) => {
			if (finished) return;
			finished = true;
			children.delete(child);
			resolve(success);
		};
		child.once("error", (error) => {
			console.error("内容构建进程启动失败：", error);
			finish(false);
		});
		child.once("exit", (code, signal) => {
			if (stopping) return finish(false);
			if (code !== 0) {
				console.error(`内容构建失败（exit=${code ?? signal}），修复内容后保存即可重试。`);
				return finish(false);
			}
			finish(true);
		});
	});
}

async function startReactRouter() {
	if (serverStarted || stopping) return;
	try {
		const packagePath = require.resolve("@react-router/dev/package.json");
		const packageJson = JSON.parse(await readFile(packagePath, "utf8"));
		const bin = typeof packageJson.bin === "string"
			? packageJson.bin
			: packageJson.bin?.["react-router"];
		if (!bin) throw new Error("@react-router/dev package does not declare the react-router CLI.");

		const cliPath = path.resolve(path.dirname(packagePath), bin);
		const child = startChild(process.execPath, [cliPath, "dev"]);
		serverStarted = true;
		child.once("error", (error) => {
			console.error("React Router dev 启动失败：", error);
			shutdown(1);
		});
		child.once("exit", (code, signal) => {
			children.delete(child);
			if (!stopping) shutdown(code ?? (signal ? 1 : 0));
		});
	} catch (error) {
		console.error("无法定位或启动 React Router CLI：", error);
		shutdown(1);
	}
}

async function runBuildCycle() {
	if (stopping) return;
	if (buildRunning) {
		buildDirty = true;
		return;
	}

	buildRunning = true;
	buildDirty = false;
	try {
		let success = await buildContent();
		if (success) await startReactRouter();

		// 构建期间发生的多次修改合并为一次补建，避免连续启动并行构建。
		if (buildDirty && !stopping) {
			buildDirty = false;
			success = await buildContent();
			if (success) await startReactRouter();
		}
	} finally {
		buildRunning = false;
		// 补建期间若又有修改，开启下一轮防抖周期，不漏掉最后一次保存。
		if (buildDirty && !stopping) scheduleBuild();
	}
}

function scheduleBuild() {
	if (stopping) return;
	if (buildRunning) {
		buildDirty = true;
		return;
	}
	clearTimeout(debounceTimer);
	debounceTimer = setTimeout(() => {
		debounceTimer = undefined;
		void runBuildCycle();
	}, 200);
}

function isRelevantChange(filename) {
	if (!filename) return false;
	const relative = String(filename).replaceAll("\\", "/").replace(/^\.\//, "");
	if (relative === "config.ts" || relative === "lib/icon-names.ts") return true;
	return /^(content|assets|plugins|constants)\//.test(relative);
}

async function handleSourceChange(filename) {
	if (!isRelevantChange(filename)) return;
	const relative = String(filename).replaceAll("\\", "/");
	let signature;
	try {
		const bytes = await readFile(path.join(projectRoot, "src", relative));
		signature = createHash("sha256").update(bytes).digest("hex");
	} catch (error) {
		if (error.code === "EISDIR") return;
		if (error.code !== "ENOENT") {
			console.error("无法读取变更文件：", relative, error);
			scheduleBuild();
			return;
		}
		signature = "missing";
	}
	// Windows 保存文件可能报告多个相同事件；内容未变时无需再次编译。
	if (changeSignatures.get(relative) === signature) return;
	changeSignatures.set(relative, signature);
	scheduleBuild();
}

function shutdown(code = 0) {
	if (stopping) return;
	stopping = true;
	clearTimeout(debounceTimer);
	watcher?.close();
	for (const child of children) child.kill();
	process.exitCode = code;
}

process.on("SIGINT", () => shutdown(130));
process.on("SIGTERM", () => shutdown(143));

try {
	watcher = watch(path.join(projectRoot, "src"), { recursive: true }, (_eventType, filename) => {
		void handleSourceChange(filename);
	});
	watcher.on("error", (error) => {
		console.error("src 目录监听失败：", error);
		shutdown(1);
	});
} catch (error) {
	console.error("无法启动 src 目录监听：", error);
	shutdown(1);
}

if (!stopping) void runBuildCycle();
