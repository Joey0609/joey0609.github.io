import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
export function woodTexture() {
	const c = document.createElement("canvas");
	c.width = 512;
	c.height = 256;
	const ctx = c.getContext("2d")!;
	ctx.fillStyle = "#9a7150";
	ctx.fillRect(0, 0, 512, 256);
	for (let i = 0; i < 190; i++) {
		ctx.strokeStyle = `rgba(${i % 3 ? "50,30,18" : "226,189,133"},${0.035 + (i % 5) * 0.012})`;
		ctx.lineWidth = 0.5 + (i % 3) * 0.35;
		ctx.beginPath();
		const y = (i / 190) * 256;
		ctx.moveTo(0, y);
		for (let x = 0; x <= 512; x += 16)
			ctx.lineTo(
				x,
				y + Math.sin(x * 0.023 + i * 3) * 2.5 + Math.sin(x * 0.009 + i) * 3,
			);
		ctx.stroke();
	}
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	t.wrapS = t.wrapT = RepeatWrapping;
	t.repeat.set(2, 1);
	return t;
}
export function codeTexture() {
	const c = document.createElement("canvas");
	c.width = 1024;
	c.height = 640;
	const ctx = c.getContext("2d")!;
	ctx.fillStyle = "#111d2b";
	ctx.fillRect(0, 0, 1024, 640);
	ctx.fillStyle = "#243248";
	ctx.fillRect(0, 0, 1024, 40);
	ctx.fillStyle = "#a6b6c4";
	ctx.font = "18px monospace";
	ctx.fillText("navigation.ts   /   src", 32, 27);
	const lines = [
		'import { network, observe } from "./world";',
		"",
		"const state = createNavigation({",
		'  mode: "cooperative",',
		'  reference: "relative",',
		"});",
		"",
		"function update(time: number) {",
		"  const ranges = network.sample(time);",
		"  const topology = estimate(ranges);",
		"",
		"  return observe({",
		"    topology,",
		"    motion: state.integrate(time),",
		"    uncertainty: ranges.quality,",
		"  });",
		"}",
		"",
		"// Per aspera ad astra.",
		"export default update;",
	];
	lines.forEach((line, i) => {
		const y = 75 + i * 25;
		ctx.fillStyle = "#44566d";
		ctx.fillText(String(i + 1).padStart(2, " "), 20, y);
		ctx.fillStyle = line.startsWith("//")
			? "#719180"
			: i % 3 === 0
				? "#d7b781"
				: i % 3 === 1
					? "#8cb9c7"
					: "#b3bed5";
		ctx.fillText(line, 78, y);
	});
	ctx.fillStyle = "#1e3046";
	ctx.fillRect(0, 610, 1024, 30);
	ctx.fillStyle = "#8ea5bd";
	ctx.font = "16px monospace";
	ctx.fillText(
		"TypeScript     UTF-8                                      main",
		24,
		631,
	);
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	return t;
}
