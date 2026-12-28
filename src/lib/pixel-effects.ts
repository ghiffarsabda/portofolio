// Tiny pixel-art effects, drawn at 1 canvas pixel per art pixel and scaled up with CSS.
// 1 art pixel = 0.1em by default, so a letter of the subtitle's mono font is about 6 wide.
const LETTER = 6.12;
const HOLD = 300;
const DISSOLVE = 120;

type Draw = (ctx: CanvasRenderingContext2D, t: number) => void;

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const progress = (t: number, start: number, duration: number) =>
	t < start ? 0 : Math.min((t - start) / (duration || 1), 1);
const easeOut = (p: number) => 1 - (1 - p) ** 3;

function sprite(ctx: CanvasRenderingContext2D, rows: string[], colors: Record<string, string>, x: number, y: number) {
	rows.forEach((row, dy) =>
		[...row].forEach((c, dx) => {
			if (!colors[c]) return;
			ctx.fillStyle = colors[c];
			ctx.fillRect(Math.round(x) + dx, Math.round(y) + dy, 1, 1);
		})
	);
}

/** Play `draw` for `duration` ms, hold the result, then dissolve it pixel by pixel (hold = 0 skips both). */
function run(canvas: HTMLCanvasElement, width: number, height: number, duration: number, draw: Draw, { hold = HOLD, pixel = 0.1 } = {}) {
	Object.assign(canvas, { width, height });
	canvas.style.width = `${width * pixel}em`;
	const ctx = canvas.getContext('2d')!;
	const noise = Array.from({ length: width * height }, Math.random);
	return new Promise<void>((resolve) => {
		let start: number | undefined;
		requestAnimationFrame(function frame(now) {
			const t = now - (start ??= now);
			ctx.clearRect(0, 0, width, height);
			const gone = progress(t, duration + hold, hold && DISSOLVE);
			if (gone === 1) return resolve();
			draw(ctx, t);
			if (gone) {
				noise.forEach((n, i) => {
					if (n < gone) ctx.clearRect(i % width, Math.floor(i / width), 1, 1);
				});
			}
			requestAnimationFrame(frame);
		});
	});
}

// A speck's life: bud, tiny flower, scattered petals, gone
const POP = [['...', '.p.', '...'], ['.p.', 'pyp', '.p.'], ['.p.', 'pyp', '.p.'], ['p.p', '...', 'p.p']];

/** Tiny flowers popping at the word's bottom-left and top-right corners. */
export function flowerPop(canvas: HTMLCanvasElement) {
	const [w, h] = [54, 26];
	const life = 180;
	const corners = [
		{ x: 6, y: 18 },
		{ x: 47, y: 8 }
	];
	const specks = corners.flatMap(({ x, y }) =>
		Array.from({ length: 6 }, (_, i) => ({
			x: x + rand(-5, 4),
			y: y + rand(-4, 3),
			delay: i * 35,
			colors: { p: pick(['#ff6fb5', '#ff9ed2', '#ffffff', '#c792ff']), y: '#ffd23f' }
		}))
	);
	const draw: Draw = (ctx, t) => {
		for (const { x, y, delay, colors } of specks) {
			const stage = POP[Math.floor(((t - delay) / life) * POP.length)];
			if (stage) sprite(ctx, stage, colors, x, y);
		}
	};
	return run(canvas, w, h, 5 * 35 + life, draw, { hold: 0 });
}

// Canvas around the name: the name itself is 260 x 24 art pixels, the rest is room to scatter
const [NAME_W, NAME_H] = [260, 24];
const [STAGE_W, STAGE_H] = [280, 84];

/** The name breaks into chunky pixels that scatter, hang for a moment, then snap back. */
export function pixelScatter(canvas: HTMLCanvasElement, tiles: string[]) {
	const [left, top] = [(STAGE_W - NAME_W) / 2, (STAGE_H - NAME_H) / 2];

	// Rasterise the lettering to find which pixels it covers
	const ctx = new OffscreenCanvas(NAME_W, NAME_H).getContext('2d')!;
	const scale = NAME_W / 1420;
	ctx.setTransform(scale, 0, 0, scale, -5 * scale, 0);
	for (const points of tiles) ctx.fill(new Path2D(`M${points}Z`));
	const { data } = ctx.getImageData(0, 0, NAME_W, NAME_H);

	// Each block splits into four chunks that fly as one piece
	const chunks = tiles.map((points) => {
		const corners = points.split(' ').map((p) => p.split(',').map(Number));
		const [xs, ys] = [corners.map((c) => (c[0] - 5) * scale), corners.map((c) => c[1] * scale)];
		const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
		const moves = Array.from({ length: 4 }, () => {
			const angle = rand(0, Math.PI * 2);
			const distance = rand(2, 7);
			return { dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance };
		});
		return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, moves };
	});
	const pixels = Array.from({ length: NAME_W * NAME_H }, (_, i) => i)
		.filter((i) => data[i * 4 + 3] > 127)
		.map((i) => {
			const [x, y] = [i % NAME_W, Math.floor(i / NAME_W)];
			const [px, py] = [x + 0.5, y + 0.5];
			const outside = (c: (typeof chunks)[number]) =>
				Math.max(Math.abs(px - c.cx) - c.w / 2, Math.abs(py - c.cy) - c.h / 2);
			const block = chunks.reduce((a, b) => (outside(b) < outside(a) ? b : a));
			const move = block.moves[(px < block.cx ? 0 : 1) + (py < block.cy ? 0 : 2)];
			return { x: left + x, y: top + y, ...move };
		});

	const [out, hang, back] = [300, 130, 130];
	const draw: Draw = (ctx, t) => {
		const spread =
			easeOut(progress(t, 0, out)) *
			(1 + 0.1 * progress(t, out, hang)) *
			(1 - progress(t, out + hang, back) ** 3);
		ctx.fillStyle = '#fff';
		for (const { x, y, dx, dy } of pixels) {
			ctx.fillRect(x + Math.round(dx * spread), y + Math.round(dy * spread), 1, 1);
		}
	};
	return run(canvas, STAGE_W, STAGE_H, out + hang + back, draw, { hold: 0 });
}

/** White dust knocked out of the name's top and bottom edges on impact. */
export function impactDust(canvas: HTMLCanvasElement) {
	const [w, h] = [STAGE_W, STAGE_H];
	const duration = 480;
	const dust = Array.from({ length: 130 }, () => {
		const side = Math.random() < 0.5 ? -1 : 1;
		return {
			x: w / 2 + rand(-0.5, 0.5) * NAME_W,
			y: h / 2 + (side * NAME_H) / 2,
			dx: rand(-9, 9),
			dy: side * rand(3, 26),
			size: pick([1, 1, 2, 2, 3]),
			life: rand(0.4, 1) * duration,
			color: pick(['#ffffff', '#ffffff', '#d9d9d9', '#a6a6a6'])
		};
	});
	const draw: Draw = (ctx, t) => {
		for (const d of dust) {
			const p = progress(t, 0, d.life);
			if (p === 1) continue;
			const size = Math.ceil(d.size * (1 - p));
			ctx.fillStyle = d.color;
			ctx.fillRect(Math.round(d.x + d.dx * easeOut(p)), Math.round(d.y + d.dy * easeOut(p)), size, size);
		}
	};
	return run(canvas, w, h, duration, draw, { hold: 0 });
}

/** Bars rising from the baseline, each pushing its letter up, then dropping it back. */
export async function barChart(canvas: HTMLCanvasElement, letters: HTMLElement[]) {
	const [w, h] = [31, 8];
	const bars = [2, 3, 4, 5, 7]; // tallest that keeps the letters clear of the line above
	const grow = 420;
	await run(canvas, w, h, grow, (ctx, t) => {
		const fall = 1 - progress(t, grow + HOLD, DISSOLVE) ** 2;
		bars.forEach((full, i) => {
			const height = Math.round(full * easeOut(progress(t, i * 55, 200)));
			const x = Math.round((i + 0.5) * LETTER - 2.5);
			const y = h - height;
			ctx.fillStyle = '#ff4800';
			ctx.fillRect(x, y, 5, height);
			ctx.fillStyle = '#ff9466';
			ctx.fillRect(x, y, 5, Math.min(height, 1));
			ctx.fillStyle = '#b83300';
			ctx.fillRect(x + 4, y + 1, 1, Math.max(height - 1, 0));
			letters[i].style.transform = `translateY(${(-height * fall) / 10}em)`;
		});
	});
	for (const letter of letters) letter.style.transform = '';
}

const COIN = ['.llllll.', 'gggwgggg', '.dddddd.'];
const GOLD = { l: '#ffe680', g: '#ffc21a', w: '#fff6c9', d: '#b87400' };

/** Gold coins dropping into two word-high stacks beside "cheap.", jolting as each one lands. */
export async function coinStacks(canvas: HTMLCanvasElement) {
	const [w, h] = [19, 26];
	const stacks = [6, 4];
	const interval = 70;
	const drop = 130;
	// Bottom coins first, alternating between the stacks
	const coins = Array.from({ length: Math.max(...stacks) }, (_, level) =>
		stacks.flatMap((n, stack) => (level < n ? [{ level, stack }] : []))
	).flat();
	const draw: Draw = (ctx, t) => {
		coins.forEach(({ level, stack }, i) => {
			const p = progress(t, i * interval, drop);
			if (!p) return;
			sprite(ctx, COIN, GOLD, 1 + stack * 9, h - 3 - level * 2 - 12 * (1 - p * p));
		});
		const landed = Math.min(Math.floor((t - drop) / interval), coins.length - 1);
		const jolt = landed < 0 ? 0 : 0.06 * (1 - progress(t, drop + landed * interval, interval));
		canvas.style.transform = `translate(${landed % 2 ? jolt : -jolt}em, ${jolt}em)`;
	};
	await run(canvas, w, h, coins.length * interval + drop, draw, { pixel: 0.05 });
	canvas.style.transform = '';
}
