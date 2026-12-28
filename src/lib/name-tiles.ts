// The lettering in name.svg, cut into roughly square blocks.
// Units match name.svg, with y = 0 at the top of the letters.
export const VIEW_BOX = '5 -0.21 1420 132';

type Rect = [x0: number, x1: number, y0: number, y1: number];
type Glyph = { rects: Rect[]; extra?: string[] };

const [A, B, C, D] = [5.13, 38.07, 71.02, 103.96]; // column edges
const H = 131.57;
const full = (x0: number, x1: number): Rect => [x0, x1, 0, H];
const top = (x0: number, x1: number): Rect => [x0, x1, 0, 30.18];
const mid = (x0: number, x1: number): Rect => [x0, x1, 50.89, 79.89];
const bottom = (x0: number, x1: number): Rect => [x0, x1, 101.59, H];

const glyphs: Record<string, Glyph> = {
	G: { rects: [full(A, B), top(B, C), bottom(B, C), top(C, D), [C, D, 79.89, H]] },
	H: { rects: [full(A, B), mid(B, C), full(C, D)] },
	I: { rects: [full(A, B)] },
	F: { rects: [full(A, B), top(B, C), mid(B, C), top(C, 103.56), mid(C, 103.56)] },
	A: { rects: [full(A, B), top(B, C), [B, C, 64.9, 94.88], full(C, D)] },
	R: {
		rects: [full(A, B), top(B, C), [B, C, 64.9, 94.88], [C, D, 0, 94.88]],
		extra: ['52.27,94.88 84.63,94.88 103.96,131.57 71.02,131.57']
	},
	S: {
		rects: [[A, B, 0, 79.89], bottom(A, B), top(B, C), mid(B, C), bottom(B, C), top(C, D), [C, D, 50.89, H]]
	},
	B: {
		rects: [full(A, B), top(B, C), mid(B, C), bottom(B, C), [C, D, 0, 50.89], [C, D, 79.89, H]],
		extra: ['71.02,50.89 103.96,50.89 89.36,65.49 103.96,79.89 71.02,79.89']
	},
	D: {
		rects: [
			top(3.16, 36.1),
			[9.66, 36.1, 30.18, 101.59],
			bottom(3.16, 36.1),
			top(36.1, 69.04),
			bottom(36.1, 69.04),
			full(69.04, 101.98)
		]
	}
};

const letters: [string, number][] = [
	['G', 0], ['H', 119.14], ['I', 238.29], ['F', 291.55], ['F', 410.3], ['A', 529.05], ['R', 648.19],
	['S', 846.44], ['A', 965.38], ['B', 1084.53], ['D', 1203.67], ['A', 1320.85]
];

/** SVG polygon `points`, one per block. */
export const tiles = letters.flatMap(([letter, dx]) => {
	const { rects, extra = [] } = glyphs[letter];
	const blocks = rects.flatMap(([x0, x1, y0, y1]) => {
		const n = Math.max(1, Math.round((y1 - y0) / 33));
		const h = (y1 - y0) / n;
		return Array.from({ length: n }, (_, i) => {
			const [t, b] = [y0 + i * h, y0 + (i + 1) * h];
			return `${x0},${t} ${x1},${t} ${x1},${b} ${x0},${b}`;
		});
	});
	return [...blocks, ...extra].map((points) =>
		points
			.split(' ')
			.map((p) => {
				const [x, y] = p.split(',').map(Number);
				return `${(x + dx).toFixed(2)},${y.toFixed(2)}`;
			})
			.join(' ')
	);
});
