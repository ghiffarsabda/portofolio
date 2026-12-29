// Draws the swarm and the name's tiles it carries. One canvas instead of an animation per
// cursor and tile, which phones can't keep up with.
import { tiles } from '#lib/name-tiles.ts';

const FADE = 175;

/** cubic-bezier(0.3, 0, 0.2, 1), so tiles move exactly like the cursors that carry them */
function ease(p: number) {
	let [low, high] = [0, 1];
	for (let i = 0; i < 14; i++) {
		const t = (low + high) / 2;
		if (0.9 * (1 - t) ** 2 * t + 0.6 * (1 - t) * t ** 2 + t ** 3 < p) low = t;
		else high = t;
	}
	return 3 * (1 - low) * low ** 2 + low ** 3;
}

/** The arrow, drawn once; its tip is at (2, 2). */
function arrow(ratio: number, accent: string) {
	const canvas = document.createElement('canvas');
	Object.assign(canvas, { width: 20 * ratio, height: 22 * ratio });
	const ctx = canvas.getContext('2d')!;
	ctx.scale(ratio, ratio);
	Object.assign(ctx, { fillStyle: accent, strokeStyle: '#fff', lineWidth: 1.5, lineJoin: 'round' });
	const path = new Path2D('M2 2v15.5l4.3-3.8 2.9 6.3 3-1.4-2.8-6.1H15z');
	ctx.fill(path);
	ctx.stroke(path);
	return canvas;
}

/** The tiles of a name that fills `name` (where each belongs, and how to carry it there), and cursors. */
export function swarmCanvas(canvas: HTMLCanvasElement, name: DOMRect, accent: string) {
	const ratio = Math.min(devicePixelRatio, 2);
	Object.assign(canvas, { width: innerWidth * ratio, height: innerHeight * ratio });
	const ctx = canvas.getContext('2d')!;
	const unit = name.width / 1420;
	const [left, top] = [name.left - 5 * unit, name.top + 0.21 * unit]; // name.svg's viewBox is 5 -0.21 1420 132
	const sprite = arrow(ratio, accent);
	type Flight = { x: number; y: number; dx: number; dy: number; start: number; duration: number; landed: () => void };
	const cursors: Flight[] = [];
	const flying = new Set<{ path: Path2D; dx: number; dy: number; start: number; duration: number }>();
	const placed = new Path2D();

	requestAnimationFrame(function frame(now) {
		if (!canvas.isConnected) return;
		const away = (f: { start: number; duration: number }) =>
			1 - ease(Math.min(Math.max(now - f.start, 0) / f.duration, 1));
		const fill = (color: string, path: Path2D, dx = 0, dy = 0) => {
			ctx.setTransform(unit * ratio, 0, 0, unit * ratio, (left + dx) * ratio, (top + dy) * ratio);
			ctx.fillStyle = color;
			ctx.fill(path);
		};
		ctx.resetTransform();
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		fill('#fff', placed);
		for (const tile of flying) {
			const far = away(tile);
			const white = Math.max((now - tile.start - tile.duration) / FADE, 0);
			if (white) fill('#fff', tile.path);
			ctx.globalAlpha = Math.max(1 - white, 0);
			fill(accent, tile.path, tile.dx * far, tile.dy * far);
			ctx.globalAlpha = 1;
			if (white >= 1) {
				placed.addPath(tile.path);
				flying.delete(tile);
			}
		}
		ctx.resetTransform();
		for (const c of cursors) {
			const far = away(c);
			ctx.drawImage(sprite, (c.x + c.dx * far - 2) * ratio, (c.y + c.dy * far - 2) * ratio);
			if (now - c.start >= c.duration) c.landed();
		}
		requestAnimationFrame(frame);
	});

	/** Adds a cursor; returns how to fly it from one point to another. */
	const cursor = () => {
		const c: Flight = { x: -40, y: -40, dx: 0, dy: 0, start: 0, duration: 1, landed: () => {} };
		cursors.push(c);
		return (from: { x: number; y: number }, x: number, y: number, duration: number) =>
			new Promise<void>((landed) =>
				Object.assign(c, { x, y, dx: from.x - x, dy: from.y - y, start: performance.now(), duration, landed })
			);
	};

	const blocks = tiles.map((points) => {
		const n = points.split(/[ ,]+/).map(Number);
		const [xs, ys] = [n.filter((_, i) => i % 2 === 0), n.filter((_, i) => i % 2)];
		const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
		const path = new Path2D(`M${points}Z`);
		return {
			r: new DOMRect(left + x0 * unit, top + y0 * unit, (x1 - x0) * unit, (y1 - y0) * unit),
			carry: (dx: number, dy: number, duration: number) =>
				flying.add({ path, dx, dy, start: performance.now(), duration })
		};
	});
	return { blocks, cursor };
}
