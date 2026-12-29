// The tech stack card knocks everything around it out of the way as it grows.
const FRAME = 1000 / 60;
const FRAMES = 42;
const GAP = 10; // how tightly things get squeezed together, px
const FRICTION = 0.88;

export const CARD_DURATION = 500;
/** Fast, with a small overshoot. */
export const cardEase = (p: number) => 1 + 1.8 * (p - 1) ** 3 + 0.8 * (p - 1) ** 2;

type Side = 'left' | 'right' | 'top' | 'bottom';
type Unit = { els: HTMLElement[]; near: number; size: number };

/** Offsets per frame: nothing moves until it's hit, then it carries its speed into the next one. */
function collide(units: Unit[], travel: number) {
	const state = units.map(() => ({ offset: 0, speed: 0, path: [] as number[] }));
	for (let f = 0; f < FRAMES; f++) {
		let front = travel * cardEase(Math.min((f * FRAME) / CARD_DURATION, 1)) + GAP;
		units.forEach(({ near, size }, i) => {
			const s = state[i];
			const hit = front - near - s.offset;
			if (hit > 0) {
				s.offset += hit;
				s.speed = Math.max(s.speed, hit);
			} else {
				s.offset += s.speed;
				s.speed *= FRICTION;
			}
			s.path.push(s.offset);
			front = near + s.offset + size + GAP;
		});
	}
	return state.map((s) => s.path);
}

/** Shoves `els` away from a card growing from `a` to `b`; call the result to let them spring back. */
export function shove(els: HTMLElement[], a: DOMRect, b: DOMRect, still: boolean) {
	const units: Record<Side, Unit[]> = { left: [], right: [], top: [], bottom: [] };
	const columns = new Map<Element, Unit>();
	for (const el of els) {
		const r = el.getBoundingClientRect();
		const section = el.closest('section')!;
		const s = section.getBoundingClientRect();
		// Other columns move as one piece; whatever shares the card's column goes up or down
		if (s.right <= a.left || s.left >= a.right) {
			const side = s.right <= a.left ? 'left' : 'right';
			const near = side === 'left' ? a.left - s.right : s.left - a.right;
			let unit = columns.get(section);
			if (!unit) {
				unit = { els: [], near, size: s.width };
				columns.set(section, unit);
				units[side].push(unit);
			}
			unit.els.push(el);
		} else {
			const side = r.top < a.top ? 'top' : 'bottom';
			units[side].push({ els: [el], near: side === 'top' ? a.top - r.bottom : r.top - a.bottom, size: r.height });
		}
	}
	const travel = { left: a.left - b.left, right: b.right - a.right, top: a.top - b.top, bottom: b.bottom - a.bottom };
	const middle = (a.top + a.bottom) / 2;

	const animations = (Object.keys(units) as Side[]).flatMap((side) => {
		const horizontal = side === 'left' || side === 'right';
		const sign = side === 'left' || side === 'top' ? -1 : 1;
		// Stacked phone rows share a side, so only chain columns that are really next to each other
		const rows = Map.groupBy(units[side], (u) => (horizontal ? u.els[0].getBoundingClientRect().top : 0));
		return [...rows.values()].flatMap((row) => {
			row.sort((p, q) => p.near - q.near);
			const paths = collide(row, Math.max(travel[side], 50));
			return row.flatMap(({ els }, i) =>
				els.map((el) => {
					const r = el.getBoundingClientRect();
					// Hit off-centre, so it tips over a little
					const lean = horizontal ? sign * Math.sign(middle - (r.top + r.bottom) / 2 || 1) : 0;
					const frames = paths[i].map((offset, f) => {
						const speed = offset - (paths[i][f - 1] ?? 0);
						const fade = horizontal ? (f / FRAMES - 0.35) / 0.4 : (f / FRAMES - 0.08) / 0.2;
						return {
							translate: horizontal ? `${sign * offset}px 0` : `0 ${sign * offset}px`,
							rotate: `${lean * Math.min(speed * 0.35, 7)}deg`,
							opacity: 1 - Math.min(Math.max(fade, 0), 1)
						};
					});
					const animation = el.animate(frames, { duration: still ? 0 : FRAMES * FRAME, fill: 'forwards' });
					return { el, animation, order: i };
				})
			);
		});
	});

	return () => {
		for (const { el, animation, order } of animations) {
			const { translate, rotate, opacity } = getComputedStyle(el);
			animation.cancel();
			if (still) continue;
			el.animate(
				[
					{ translate, rotate, opacity },
					{ translate: '0 0', rotate: '0deg', opacity: 1 }
				],
				{ duration: 420, delay: 40 + order * 35, fill: 'backwards', easing: 'cubic-bezier(0.3, 1.35, 0.6, 1)' }
			);
		}
	};
}
