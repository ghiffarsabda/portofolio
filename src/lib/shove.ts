// The tech stack card pushes everything around it out of the way as it grows.
export const CARD_DURATION = 440;
/** Starts gently, moves fast, lands softly. */
export const cardEase = (p: number) => 1 - (1 - p ** 1.4) ** 4;

const FRAMES = 14;
const SAMPLES = Array.from({ length: FRAMES + 1 }, (_, f) => cardEase(f / FRAMES));
const GAP = 10; // how tightly things get squeezed together, px
const SOFTNESS = 14; // px over which contact builds up, so nothing jerks into motion

type Side = 'left' | 'right' | 'top' | 'bottom';
type Unit = { els: HTMLElement[]; near: number; size: number; top: number };

/** max(0, x), but rounded off */
const soft = (x: number) => (x > SOFTNESS * 20 ? x : SOFTNESS * Math.log1p(Math.exp(x / SOFTNESS)));

/** Offsets per frame: each one yields as the card, or the one before it, presses up against it. */
function press(units: Unit[], travel: number) {
	const paths = units.map(() => [] as number[]);
	for (const progress of SAMPLES) {
		let front = travel * progress + GAP;
		units.forEach(({ near, size }, i) => {
			const offset = soft(front - near);
			paths[i].push(offset);
			front = near + offset + size + GAP;
		});
	}
	return paths.map((path) => path.map((offset) => offset - path[0]));
}

/** Pushes `els` away from a card growing from `a` to `b`; call the result to let them slide back. */
export function shove(els: HTMLElement[], from: Element, a: DOMRect, b: DOMRect, still: boolean) {
	const units: Record<Side, Unit[]> = { left: [], right: [], top: [], bottom: [] };
	const columns = new Map<Element, Unit>();
	for (const el of els) {
		const r = el.getBoundingClientRect();
		const section = el.closest('section')!;
		// Other columns move as one piece; whatever shares the card's column goes up or down.
		// On phones a group can have two columns itself: then only the other column moves over.
		const own = section.contains(from) && (r.right <= a.left || r.left >= a.right);
		const s = own ? r : section.getBoundingClientRect();
		if (s.right <= a.left || s.left >= a.right) {
			const side = s.right <= a.left ? 'left' : 'right';
			const near = side === 'left' ? a.left - s.right : s.left - a.right;
			let unit = columns.get(section);
			if (!unit) {
				unit = { els: [], near, size: s.width, top: section.getBoundingClientRect().top };
				columns.set(section, unit);
				units[side].push(unit);
			}
			if (own) {
				const far = Math.max(unit.near + unit.size, near + s.width);
				unit.near = Math.min(unit.near, near);
				unit.size = far - unit.near;
				unit.els.push(el);
			} else unit.els = [section]; // one animation instead of three or four
		} else {
			const side = r.top < a.top ? 'top' : 'bottom';
			units[side].push({ els: [el], near: side === 'top' ? a.top - r.bottom : r.top - a.bottom, size: r.height, top: r.top });
		}
	}
	const travel = { left: a.left - b.left, right: b.right - a.right, top: a.top - b.top, bottom: b.bottom - a.bottom };

	const animations = (Object.keys(units) as Side[]).flatMap((side) => {
		const horizontal = side === 'left' || side === 'right';
		const sign = side === 'left' || side === 'top' ? -1 : 1;
		// Stacked phone rows share a side, so only chain columns that are really next to each other
		const rows = Map.groupBy(units[side], (u) => (horizontal ? u.top : 0));
		return [...rows.values()].flatMap((row) => {
			row.sort((p, q) => p.near - q.near);
			const paths = press(row, Math.max(travel[side], 50));
			return row.flatMap(({ els }, i) => {
				const frames = paths[i].map((offset, f) => {
					const fade = horizontal ? (f / FRAMES - 0.2) / 0.5 : (f / FRAMES - 0.05) / 0.3;
					return {
						translate: horizontal ? `${sign * offset}px 0` : `0 ${sign * offset}px`,
						opacity: 1 - Math.min(Math.max(fade, 0), 1)
					};
				});
				return els.map((el) => ({
					el,
					animation: el.animate(frames, { duration: still ? 0 : CARD_DURATION, fill: 'forwards' })
				}));
			});
		});
	});

	return () => {
		// Read everything first, then write, so the browser lays out only once
		const starts = animations.map(({ el }) => {
			const { translate, opacity } = getComputedStyle(el);
			return { translate, opacity };
		});
		animations.forEach(({ el, animation }, i) => {
			animation.cancel();
			if (still) return;
			// In step with the shrinking card, just behind its edge
			el.animate([starts[i], { translate: '0 0', opacity: 1 }], {
				duration: CARD_DURATION,
				delay: 25,
				fill: 'backwards',
				easing: `linear(${SAMPLES.map((v) => v.toFixed(4))})`
			});
		});
	};
}
