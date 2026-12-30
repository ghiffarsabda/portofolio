<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	// Canva SVG export, trimmed to the lettering
	import name from '#lib/assets/name.svg?raw';
	import { barChart, coinStacks, flowerPop } from '#lib/pixel-effects.ts';
	import { CARD_DURATION, cardEase, shove } from '#lib/shove.ts';
	import { archive } from '#lib/archive.ts';
	import { history, type History } from '#lib/history.ts';
	import { projects } from '#lib/projects.ts';
	import { stack, type Tool } from '#lib/stack.ts';
	import { swarmCanvas } from '#lib/swarm-canvas.ts';

	/** A cursor: an element, or one drawn on the swarm's canvas */
	type Agent = { x: number; y: number; el?: Element; fly?: ReturnType<ReturnType<typeof swarmCanvas>['cursor']> };
	/** Something to place: where it goes, and what to do when it's carried there from (dx, dy) away */
	type Item = { r: DOMRect; carry: (dx: number, dy: number, duration: number) => void };

	const AGENTS = 20;
	const ACCENT = '#ff4800';
	const EASE = 'cubic-bezier(0.3, 0, 0.2, 1)';

	let phase = $state<'idle' | 'playing' | 'done'>('idle');
	let select = $state<'off' | 'dragging' | 'selected'>('off');
	let small = $state(false);
	let raised = $state(false);
	let page: HTMLElement;
	let stacked = $state(false);
	let skipped = $state(false);
	let next: (() => void) | undefined;
	let company = $state<string>(); // whose timeline and history are showing
	let shown = $state<string>(); // the history in the panel, kept while it slides out
	let hovering: ReturnType<typeof setTimeout> | undefined;
	let expanded = $state.raw<{ tool: Tool; from: Element }>(); // the tool filling the stack area
	let stackList: HTMLElement;
	let main: HTMLElement;
	let selection = $state<HTMLElement>();
	let heading: HTMLElement;
	let subtitle: HTMLElement;
	let swarm = $state<HTMLCanvasElement>();
	let overlay = $state<HTMLElement>();
	let haunting = $state(false);
	let ghost = $state<HTMLElement>();
	let scare: (() => void) | undefined;
	let haunted = false;
	let projectList: HTMLElement;
	let placed = $state<string[]>([]); // the sections under the stack that are filled
	let crews = $state.raw<{ name: string; size: number; ready: (overlay: HTMLElement) => void }[]>([]); // the ones being filled
	const settled = $derived(stacked && !crews.length);
	const waiting = (name: string) => !skipped && !placed.includes(name);

	const rand = (min: number, max: number) => min + Math.random() * (max - min);
	const clamp = (v: number, max: number) => Math.min(Math.max(v, 8), max - 24);
	/** Every step of the intro waits through this. Once skipped it never resolves, so the intro just stops. */
	const live = <T,>(step: Promise<T>) => step.then((v) => (skipped ? new Promise<never>(() => {}) : v));
	const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
	const sleep = (ms: number) => live(wait(ms));
	/** Browsers may never call an animation finished once it's off screen, so this doesn't wait for long. */
	const finished = (animation: Animation, duration: number) => Promise.race([animation.finished, wait(duration + 100)]);
	const translate = (x: number, y: number) => `translate(${x}px, ${y}px)`;

	/** A random point just outside the viewport. Beside it, if a point below would make the page taller. */
	function offscreen(beside = false) {
		const [w, h] = [innerWidth, innerHeight];
		return beside || Math.random() < 0.5
			? { x: Math.random() < 0.5 ? -40 : w + 40, y: rand(0, h) }
			: { x: rand(0, w), y: Math.random() < 0.5 ? -40 : h + 40 };
	}

	const move = (...args: Parameters<typeof glide>) => live(glide(...args));

	function glide(agent: Agent, x: number, y: number, duration: number, easing = EASE, extra: PropertyIndexedKeyframes = {}) {
		const start = { x: agent.x, y: agent.y };
		if (agent.fly) {
			Object.assign(agent, { x, y });
			return agent.fly(start, x, y, duration);
		}
		const el = agent.el as HTMLElement;
		const from = translate(agent.x, agent.y);
		const to = translate(x, y);
		Object.assign(agent, { x, y });
		el.style.transform = to;
		return finished(el.animate({ transform: [from, to], ...extra }, { duration, easing }), duration);
	}

	/** Drag out a bounding box around `target`. `slow` stretches the timing. */
	async function drawBox(agent: Agent, box: HTMLElement, target: HTMLElement, slow = 1) {
		const pad = 8;
		const r = target.getBoundingClientRect();
		const [left, top] = [r.left - pad, r.top - pad];
		const [width, height] = [r.width + pad * 2, r.height + pad * 2];
		await move(agent, left, top, 300 * slow);
		Object.assign(box.style, {
			left: `${left}px`,
			top: `${top}px`,
			width: `${width}px`,
			height: `${height}px`,
			opacity: '1'
		});
		box.animate(
			{ width: ['0px', `${width}px`], height: ['0px', `${height}px`] },
			{ duration: 350 * slow, easing: EASE }
		);
		await move(agent, left + width, top + height, 350 * slow);
	}

	/** Measured all at once: doing it one by one between animations makes phones stutter. */
	const measure = (els: HTMLElement[]): Item[] =>
		els.filter((el) => el.getClientRects().length).map((el) => ({
			r: el.getBoundingClientRect(),
			async carry(dx, dy, duration) {
				el.style.opacity = '1';
				el.style.color = ACCENT; // not part of the animation, so that can run on the GPU
				await live(finished(el.animate({ transform: [translate(dx, dy), translate(0, 0)] }, { duration, easing: EASE }), duration));
				el.style.color = '';
				el.animate([{ color: ACCENT }, {}], 175);
			}
		}));

	/** Pick an item up near its slot and drag it home. `slow` stretches the timing. */
	async function place(agent: Agent, { r, carry }: Item, slow = 1) {
		const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
		const x = clamp(cx + rand(-180, 180), innerWidth);
		const y = clamp(cy + rand(90, 220) * (Math.random() < 0.5 ? -1 : 1), innerHeight);
		await move(agent, x, y, rand(70, 120) * slow);

		const duration = rand(130, 200) * slow;
		carry(x - cx, y - cy, duration);
		await move(agent, cx, cy, duration);
	}

	async function play(canvas: HTMLCanvasElement, overlay: HTMLElement) {
		const { blocks, cursor } = swarmCanvas(canvas, heading.querySelector('.name')!.getBoundingClientRect(), ACCENT);
		const agents: Agent[] = Array.from({ length: AGENTS }, () => ({ fly: cursor(), ...offscreen() }));
		const [nameBox, subtitleBox] = overlay.querySelectorAll<HTMLElement>('.box');
		blocks.sort(() => Math.random() - 0.5);
		const words = measure([...subtitle.querySelectorAll<HTMLElement>(':scope > span')].reverse());

		const nameReady = drawBox(agents[0], nameBox, heading);
		const subtitleReady = sleep(175).then(() => drawBox(agents[1], subtitleBox, subtitle));

		const work = agents.map(async (agent, i) => {
			let item: Item | undefined;
			// Agents 1 and 2 set the subtitle, then help with the name.
			if (i === 1 || i === 2) {
				await subtitleReady;
				while ((item = words.pop())) await place(agent, item);
			}
			await nameReady;
			if (i > 2) await sleep(rand(0, 200));
			while ((item = blocks.pop())) await place(agent, item);
		});
		// Each cursor leaves as soon as it runs out of work
		work.forEach(async (job, i) => {
			await job;
			const exit = offscreen();
			move(agents[i], exit.x, exit.y, 300);
		});
		await Promise.all(work);

		// Everything is placed: fade the boxes and let the last cursors leave
		for (const box of [nameBox, subtitleBox]) {
			box.animate({ opacity: [1, 0] }, { duration: 125, fill: 'forwards' });
		}
		await sleep(300);
	}

	/** A line rushes in from the left, lingers under the word, then rushes out to the right. */
	function slideUnderline(word: Element) {
		return word.animate(
			[
				{ clipPath: 'inset(0 100% 0 0)', easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)' },
				{ clipPath: 'inset(0 8% 0 0)', offset: 0.25 },
				{ clipPath: 'inset(0 0 0 0)', offset: 0.5 },
				{ clipPath: 'inset(0 0 0 8%)', offset: 0.75, easing: 'cubic-bezier(0.7, 0, 0.9, 0.2)' },
				{ clipPath: 'inset(0 0 0 100%)' }
			],
			{ duration: 900, pseudoElement: '::after' }
		).finished;
	}

	/** The subtitle's bold words show off. */
	async function finale() {
		const [pretty, scale, cheap] = subtitle.querySelectorAll('canvas');
		await live(slideUnderline(subtitle.querySelector('.underline')!));
		await live(flowerPop(pretty));
		await live(barChart(scale, [...subtitle.querySelectorAll<HTMLElement>('.letter')]));
		await live(coinStacks(cheap));
	}

	/** One cursor selects everything and drags it diagonally into the top left corner, making room underneath. */
	async function shrink(agent: Agent, box: HTMLElement) {
		await drawBox(agent, box, main);
		select = 'selected';
		await sleep(150);

		const { width, height } = main.getBoundingClientRect();
		const before = page.getBoundingClientRect().top;
		const scale = Number(getComputedStyle(main).getPropertyValue('--small'));
		small = raised = true;
		await tick();
		const lift = before - page.getBoundingClientRect().top;
		// The subtitle also moves down a little, so the box shrinks less in height
		const drop = parseFloat(getComputedStyle(subtitle).translate.split(' ')[1]);
		const [dx, dy] = [width * (1 - scale), height * (1 - scale) - drop * scale];
		const timing = { duration: 600, easing: EASE };
		const { top, width: w, height: h } = box.style;
		const to = {
			top: `${parseFloat(top) - lift}px`,
			width: `${parseFloat(w) - dx}px`,
			height: `${parseFloat(h) - dy}px`
		};
		// Invisible, but it keeps these off the compositor, where they'd run ahead of the resizing box
		const inStep = { outlineOffset: ['0px', '1px'] };
		page.animate({ translate: [`0 ${lift}px`, '0 0'], ...inStep }, timing);
		main.animate({ scale: [1, scale], ...inStep }, timing);
		subtitle.animate({ translate: ['0 0', `0 ${drop}px`], ...inStep }, timing);
		box.animate([{ top, width: w, height: h }, to], timing);
		Object.assign(box.style, to);
		await move(agent, agent.x - dx, agent.y - dy - lift, timing.duration, EASE, inStep);
		await sleep(75);

		box.animate({ opacity: [1, 0] }, { duration: 60, fill: 'forwards' });
	}

	/** The first cursor marks out the area, then a small crew fills it in reading order. */
	async function fillArea(agents: Agent[], box: HTMLElement, area: HTMLElement, contents: string, beside = false) {
		const items = measure([...area.querySelectorAll<HTMLElement>(contents)].reverse());
		await drawBox(agents[0], box, area, 1.4);
		await Promise.all(
			agents.map(async (agent, i) => {
				await sleep(i * 60);
				let item: Item | undefined;
				while ((item = items.pop())) await place(agent, item, 2.2);
				const exit = offscreen(beside);
				await move(agent, exit.x, exit.y, 400);
			})
		);
		await box.animate({ opacity: [1, 0] }, { duration: 60, fill: 'forwards' }).finished;
	}

	/** Every other section is filled the same way, once it's in view. Resolves when the first ones are. */
	const fillSections = () =>
		new Promise<void>((done) => {
			const observer = new IntersectionObserver(
				async (entries) => {
					if (skipped) return observer.disconnect();
					const seen = entries.filter((entry) => entry.isIntersecting).map(({ target }) => target as HTMLElement);
					for (const section of seen) observer.unobserve(section);
					await Promise.all(seen.map((section, i) => sleep(i * 100).then(() => fillSection(section))));
					done();
				},
				{ rootMargin: '0px 0px -40px' }
			);
			for (const section of projectList.children) observer.observe(section);
		});

	async function fillSection(section: HTMLElement) {
		const name = section.dataset.name!;
		// Down to every line of text, and a cursor for every two of them
		const pieces = ':scope > :is(h2, summary), li > :is(a, b, small, div:not(.timeline)), button :is(b, .line, .chevron)';
		const size = Math.min(Math.max(Math.ceil(section.querySelectorAll(pieces).length / 2), 3), 9);
		const overlay = await live(new Promise<HTMLElement>((ready) => (crews = [...crews, { name, size, ready }])));
		overlay.style.top = `${scrollY}px`; // from here on it scrolls along with the page
		const agents = [...overlay.querySelectorAll('.cursor')].map((el) => ({ el, ...offscreen(true) }));
		await fillArea(agents, overlay.querySelector<HTMLElement>('.box')!, section, pieces, true);
		placed.push(name);
		crews = crews.filter((crew) => crew.name !== name);
	}

	/** A lone cursor comes back to try a random card and the first company, then runs away. Visitors scare it off early. */
	async function haunt() {
		if (haunted) return;
		haunted = true;
		const scared = new Promise<never>((_, reject) => (scare = reject));
		const step = <T,>(promise: Promise<T>) => Promise.race([promise, scared]);
		let agent: Agent | undefined;
		let opened = false;
		let reading = matchMedia('(min-width: 56rem)').matches; // the visitor's mouse on the company keeps it open
		try {
			await step(wait(600));
			if (expanded || company || stackList.matches(':hover')) return;
			haunting = true;
			await tick();
			agent = { el: ghost!.firstElementChild!, ...offscreen() };
			const buttons = stackList.querySelectorAll('button');
			const button = buttons[Math.floor(rand(0, buttons.length))];
			const area = stackList.getBoundingClientRect();
			const r = button.getBoundingClientRect();
			await step(glide(agent, r.left + r.width / 2, r.top + r.height / 2, 700));
			button.click();
			await step(wait(CARD_DURATION));
			// Have a look around
			await step(glide(agent, area.left + area.width * rand(0.5, 0.8), area.top + area.height * rand(0.5, 0.8), 900));
			await step(wait(900));

			// Out of the area, so the card closes, and on to the company
			const first = projectList.querySelector('.company button')!;
			const c = first.getBoundingClientRect();
			if (crews.length || c.top < 0 || c.bottom > innerHeight) return; // it would push what's being placed, or isn't in view
			const there = glide(agent, c.left + Math.min(c.width / 2, 150), c.top + c.height / 2, 700);
			await step(wait(200));
			expanded = undefined;
			await step(there);
			if (crews.length) return;
			show(first.querySelector('b')!.textContent!);
			opened = true;
			await step(wait(700));
			// Its story is in the panel, or under it on phones
			const story = [...document.querySelectorAll('.panel .story, .timeline.open .story')].find((el) => el.getClientRects().length)!;
			const v = story.getBoundingClientRect();
			await step(glide(agent, v.left + v.width * rand(0.4, 0.7), clamp(v.top + rand(120, 260), innerHeight), 900));
			await step(wait(1300));
		} catch {
			reading = true; // scared off, maybe by scrolling through the story
		} finally {
			scare = undefined;
			if (agent) {
				if (!stackList.matches(':hover')) expanded = undefined;
				if (opened && !(reading && document.querySelector('.company:hover, .panel:hover'))) show();
				const exit = offscreen();
				await glide(agent, exit.x, exit.y, 400, 'cubic-bezier(0.5, 0, 0.9, 0.5)');
				haunting = false;
			}
		}
	}

	/** Opens a tool's card, which shoves everything else out of its way as it grows. */
	function expand(tool: Tool, from: HTMLElement) {
		if (expanded) return;
		if (stackList.querySelector('.detail')) {
			next = () => expand(tool, from); // once the last one has closed
			return;
		}
		expanded = { tool, from };
	}

	const growth = () => ({ duration: prefersReducedMotion.current ? 0 : CARD_DURATION, easing: cardEase });

	/** Knocks the other tools away while the card is open. */
	function shoveOthers(card: HTMLElement) {
		if (!expanded) return;
		const { from } = expanded;
		const others = [...stackList.querySelectorAll<HTMLElement>('h2, section > ul > li')].filter((el) => !el.contains(from));
		const release = shove(others, from, from.getBoundingClientRect(), card.getBoundingClientRect(), prefersReducedMotion.current);
		// They slide back as soon as it starts closing; the tool itself returns when the card lands on it
		from.style.opacity = '0';
		const fill = card.querySelector('.card')!;
		fill.addEventListener('outrostart', release, { once: true });
		fill.addEventListener('outroend', () => (from.style.opacity = ''), { once: true });
	}

	/** Grows an element out of its small version in the list, and back into it. */
	function grow(node: Element, from: Element) {
		const [a, b] = [from.getBoundingClientRect(), node.getBoundingClientRect()];
		const [x, y, scale] = [a.left - b.left, a.top - b.top, a.height / b.height];
		return {
			...growth(),
			// left/top rather than translate: that would run a frame ahead of the card's edges
			css: (t: number, u: number) =>
				`left: ${x * u}px; top: ${y * u}px; transform-origin: 0 0; transform: scale(${scale + (1 - scale) * t})`
		};
	}

	/** svelte/transition's fade, minus reading the element's style, which made phones hitch. */
	const fade = (_: Element, options: { delay?: number; duration: number }) => ({ ...options, css: (t: number) => `opacity: ${t}` });

	/** Like grow, but by moving the edges, so the corners keep their shape. */
	function growCard(node: Element, from: Element) {
		const [a, b] = [from.getBoundingClientRect(), node.getBoundingClientRect()];
		const inset = [a.top - b.top, b.right - a.right, b.bottom - a.bottom, a.left - b.left].map((v) => v - 6);
		return {
			...growth(),
			css: (t: number, u: number) =>
				`margin: ${inset.map((v) => `${v * u}px`).join(' ')}; opacity: ${Math.min(t * 6, 1)}`
		};
	}

	function show(name?: string) {
		clearTimeout(hovering);
		company = name;
		if (name) shown = name;
	}

	/** Closes a company from anywhere in its story, and goes back up to it. */
	function collapse(e: MouseEvent) {
		const item = (e.currentTarget as Element).closest('.company')!;
		show();
		if (item.getBoundingClientRect().top < 0) item.scrollIntoView({ behavior: prefersReducedMotion.current ? 'auto' : 'smooth' });
	}

	/** Without room for the split view there's no hovering either: companies open with a tap, whatever the pointer. */
	const hovers = (e: MouseEvent) => (e as PointerEvent).pointerType === 'mouse' && matchMedia('(min-width: 56rem)').matches;

	/** Waits a little: the page slides away under the mouse, which also needs time to reach the panel. */
	function hover(name?: string) {
		clearTimeout(hovering);
		hovering = setTimeout(() => show(name), name ? 120 : 400);
	}

	/** Any key jumps to the finished page; browser shortcuts still work as usual. */
	function onkeydown(e: KeyboardEvent) {
		scare?.();
		if (e.key === 'Escape') {
			expanded = undefined;
			show();
		}
		if (settled || e.ctrlKey || e.metaKey || e.altKey) return;
		if (e.key === ' ') e.preventDefault(); // don't scroll
		skip();
	}

	/** So does a tap, which then does nothing else. A swipe isn't cancelable, and just scrolls. */
	function ontouchend(e: TouchEvent) {
		if (settled || !e.cancelable) return;
		e.preventDefault();
		skip();
	}

	function skip() {
		skipped = true;
		for (const animation of document.getAnimations()) {
			if (animation.effect?.getComputedTiming().endTime !== Infinity) animation.finish(); // loops can't finish
		}
		for (const el of page.querySelectorAll<HTMLElement>('[style]')) el.style.color = ''; // was being carried
		phase = 'done';
		small = raised = stacked = true;
		select = 'off';
		crews = [];
		haunt();
	}

	onMount(async () => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			phase = 'done';
			small = raised = stacked = true;
			return;
		}
		try {
			// Measure with the real font, but don't wait forever for it.
			await live(Promise.race([document.fonts.ready, sleep(1000)]));
			phase = 'playing';
			await tick();
			if (swarm && overlay) await play(swarm, overlay);
		} finally {
			phase = 'done';
		}
		await tick();
		await finale();
		select = 'dragging';
		await tick();
		if (selection) {
			const agents = [...selection.querySelectorAll('.cursor')].map((el) => ({ el, ...offscreen() }));
			const [selectBox, stackBox] = selection.querySelectorAll<HTMLElement>('.box');
			await shrink(agents[0], selectBox);
			await Promise.all([fillArea(agents, stackBox, stackList, 'h2, .tool > :not(.sign)'), fillSections()]);
		}
		stacked = true;
		select = 'off';
		haunt();
	});
</script>

<svelte:window
	{onkeydown}
	{ontouchend}
	onclick={() => !settled && matchMedia('(max-width: 55.99rem)').matches && skip()}
	onwheel={() => scare?.()}
	onpointerdown={(e) => {
		scare?.();
		if (!stackList.contains(e.target as Node)) expanded = undefined;
		if (!(e.target as Element).closest('.company, .panel')) show();
	}}
/>

{#snippet logo({ color, icon, more }: Tool)}
	<svg fill={color} viewBox="0 0 24 24" aria-hidden="true"><path d={icon} />{#each more ?? [] as [fill, d]}<path {fill} {d} />{/each}</svg>
{/snippet}

{#snippet story({ title, subtitle, short, skills = [], stack = [], stats, timeline, body: Body }: History, brief = false)}
	<div class="story">
		<h3>{title}</h3>
		<div class="lead">{@html brief ? short : subtitle}</div>
		{#if skills.length || stack.length}
			<ul class="tags">
				{#each skills as skill}<li class="skill">{skill}</li>{/each}
				{#each stack as tool}<li>{tool}</li>{/each}
			</ul>
		{/if}
		{#if stats}
			<div class="stats">
				{#each stats as [value, label]}
					<div class="tile"><strong>{value}</strong>{label}</div>
				{/each}
			</div>
		{/if}
		{#each timeline ?? [] as { title, period, cards }}
			<div class="chapter">
				<strong>{title}</strong>
				<span class="line">{period}</span>
				{#each cards as { name, text, url }}
					<svelte:element this={url ? 'a' : 'div'} class="tile" href={url} target={url && '_blank'} rel={url && 'noopener'}>
						<strong>{name}{#if url}<span class="sign" aria-hidden="true">↗</span>{/if}</strong>{text}
					</svelte:element>
				{/each}
			</div>
		{/each}
		{#if Body}<Body {brief} />{/if}
	</div>
{/snippet}

{#snippet chevron()}
	<svg class="chevron" viewBox="8 8 16 16" aria-hidden="true"><path d="m10 13 6 6 6-6" /></svg>
{/snippet}

{#snippet cursor()}
	<svg class="cursor" style:transform="translate(-40px, -40px)" viewBox="0 0 20 22">
		<path d="M2 2v15.5l4.3-3.8 2.9 6.3 3-1.4-2.8-6.1H15z" />
	</svg>
{/snippet}

<div class="page" class:raised class:split={company} bind:this={page} style:--accent={ACCENT}>
	<main bind:this={main} class:done={phase === 'done'} class:small>
		<h1 bind:this={heading}>
			<span class="name" role="img" aria-label="Ghiffar Sabda">{@html name}</span>
		</h1>
		<p bind:this={subtitle}>
			<span><b>A <span class="underline">builder</span></b></span> <span>of</span> <span><b>pretty{#if !skipped}<canvas class="pop" aria-hidden="true"></canvas>{/if}</b></span> <span>things</span>
			<span>that</span><br />
			<span>Runs</span> <span>at</span> <span><b>{#each 'scale' as letter}<span class="letter">{letter}</span>{/each}{#if !skipped}<canvas aria-hidden="true"></canvas>{/if}</b>,</span> <span>and</span> <span>runs</span>
			<span><b>cheap</b>.{#if !skipped}<canvas class="coins" aria-hidden="true"></canvas>{/if}</span>
		</p>
	</main>
	<div class="below">
		<!-- With a mouse, a tool expands on hover and collapses once the mouse leaves the whole area -->
		<div
			class="stack"
			class:stacked
			class:expanded
			bind:this={stackList}
			role="group"
			aria-label="Tech stack"
			onpointerenter={(e) => e.pointerType === 'mouse' && scare?.()}
			onpointerleave={(e) => e.pointerType === 'mouse' && (expanded = undefined)}
		>
			{#each stack as { type, tools }}
				<section>
					<h2>{type}</h2>
					<ul class:three={tools.length > 2}>
						{#each tools as tool}
							<li>
								{#if tool.uses}
									<button
										class="tool"
										aria-expanded={expanded?.tool === tool}
										onpointerenter={(e) => e.pointerType === 'mouse' && expand(tool, e.currentTarget)}
										onpointermove={(e) => e.pointerType === 'mouse' && expand(tool, e.currentTarget)}
										onpointerleave={() => (next = undefined)}
										onclick={(e) => (expanded ? (expanded = undefined) : expand(tool, e.currentTarget))}
									>
										{@render logo(tool)}<span>{tool.name}</span><span class="sign" aria-hidden="true">+</span>
									</button>
								{:else}
									<div class="tool">{@render logo(tool)}<span>{tool.name}</span></div>
								{/if}
							</li>
						{/each}
					</ul>
				</section>
			{/each}
			{#if expanded}
				{@const { tool, from } = expanded}
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Escape and the tool's button close it too) -->
				<div class="detail" {@attach shoveOthers} onclick={(e) => (e as unknown as PointerEvent).pointerType !== 'mouse' && (expanded = undefined)}>
					<div
						class="card"
						transition:growCard={from}
						onoutroend={() =>
							setTimeout(() => {
								next?.();
								next = undefined;
							})}
					></div>
					<div class="big-logo" transition:grow={from.children[0]}>{@render logo(tool)}</div>
					<strong transition:grow={from.children[1]}>{tool.name}</strong>
					<ul in:fade={{ delay: growth().duration * 0.3, duration: growth().duration * 0.5 }} out:fade={{ duration: growth().duration * 0.1 }}>
						{#each tool.uses ?? [] as use}<li>{use}</li>{/each}
					</ul>
					{#if tool.about}
						<div class="about" in:fade|global={{ delay: growth().duration * 0.3, duration: growth().duration * 0.5 }} out:fade|global={{ duration: growth().duration * 0.1 }}>{tool.about}</div>
					{/if}
				</div>
			{/if}
		</div>

		<div class="projects" class:busy={!settled} bind:this={projectList} role="group" aria-label="Projects">
			{#each projects as { type, items }}
				<section class:wide={type === 'Company work' || type === 'Ventures'} class:waiting={waiting(type)} data-name={type}>
					<h2>{type}</h2>
					<ul>
						{#each items as { name, about, url, live, period, place, jobs }}
							{#if jobs}
								<li
									class="company"
									onpointerenter={(e) => {
										if (!hovers(e)) return;
										scare?.();
										hover(name);
									}}
									onpointerleave={(e) => hovers(e) && hover()}
								>
									<button
										aria-expanded={company === name}
										onclick={(e) => !hovers(e) && show(company === name ? undefined : name)}
									>
										<span>
											<b>{name}</b><span class="sign" aria-hidden="true">{company === name ? '–' : '+'}</span>
											<span class="line">{about}</span>
										</span>
										<small>
											<span class="line">{period}</span>
											<span class="line">{place}</span>
										</small>
										{@render chevron()}
									</button>
									<div class="timeline" class:open={company === name}>
										<div class="fold">
											<!-- No room for a split view on phones -->
											<div class="inline">{@render story(history[name], true)}</div>
											<ol class:told={history[name].timeline || history[name].body}>
											{#each jobs as job}
												<li>
													<b>{job.title}</b>
													<small>{job.period}</small>
													{#each job.done as done}<div>{done}</div>{/each}
												</li>
											{/each}
											</ol>
										</div>
									</div>
									{#if company === name}
										<button class="collapse" transition:fade={{ duration: 200 }} onclick={collapse}>Collapse {@render chevron()}</button>
									{/if}
								</li>
							{:else}
								<li>
									{#if url}<a href={url} target="_blank" rel="noopener">{name}</a>{:else}<b>{name}</b>{/if}
									{#if live !== undefined}<small class:live>{live ? 'Active' : 'Inactive'}</small>{/if}
									<div>{about}</div>
								</li>
							{/if}
						{/each}
					</ul>
				</section>
			{/each}
			<details class:waiting={waiting('Archive')} data-name="Archive">
				<summary>Archive <small>{archive.length} older projects</small></summary>
				<ul>
					{#each archive as { name, tools, client, url }}
						<li><a href={url} target="_blank" rel="noopener">{name}</a><small>{tools}</small><small>{client}</small></li>
					{/each}
				</ul>
			</details>
		</div>
	</div>
</div>

<aside
	class="panel"
	class:open={company}
	style:--accent={ACCENT}
	aria-label="Work history"
	onpointerenter={(e) => e.pointerType === 'mouse' && company && hover(company)}
	onpointerleave={(e) => hovers(e) && hover()}
>
	{#key shown}
		{#if shown}<div in:fade={{ duration: 250 }}>{@render story(history[shown])}</div>{/if}
	{/key}
</aside>

{#if phase === 'playing'}
	<div class="overlay" bind:this={overlay} style:--accent={ACCENT} aria-hidden="true">
		<div class="box"><i>Name area</i></div>
		<div class="box below"><i>Subtitle area</i></div>
		<canvas class="tiles" bind:this={swarm}></canvas>
	</div>
{/if}

{#if select !== 'off'}
	<div class="overlay" bind:this={selection} style:--accent={ACCENT} aria-hidden="true">
		<div class="box" class:fill={select === 'dragging'}>
			{#if select === 'selected'}
				{#each [[0, 0], [100, 0], [0, 100], [100, 100]] as [x, y]}
					<span class="handle" style:left="{x}%" style:top="{y}%"></span>
				{/each}
			{/if}
		</div>
		<div class="box"><i>Tech stack area</i></div>
		{#each { length: 10 }}
			{@render cursor()}
		{/each}
	</div>
{/if}

{#each crews as { name, size, ready } (name)}
	<div class="overlay along" style:--accent={ACCENT} aria-hidden="true" {@attach ready}>
		<div class="box"><i>{name} area</i></div>
		{#each { length: size }}
			{@render cursor()}
		{/each}
	</div>
{/each}

{#if haunting}
	<div class="overlay" bind:this={ghost} style:--accent={ACCENT} aria-hidden="true">{@render cursor()}</div>
{/if}

<style>
	:global(body) {
		margin: 0;
		min-height: 100svh;
		display: grid;
		place-items: center;
		background: #191919;
		overflow-x: clip; /* tools get pushed past the edge */
	}

	.page {
		position: relative;
		align-self: start;
		margin-top: clamp(2.5rem, 9vh, 5rem);
		width: min(48rem, 84vw);
		color: #fff;
		--small: 0.6;
		--gap: 1.75rem; /* name to subtitle and subtitle to stack, once shrunk */
		--h1-gap: 1.4rem; /* full size: leaves room for both bounding boxes */
	}

	main {
		transform-origin: 0 0;
		scale: var(--small);
	}

	/* Moved, not re-laid out, so the centred page doesn't jump */
	main p {
		translate: 0 calc(var(--gap) / var(--small) - var(--h1-gap));
	}

	/* The subtitle is already small on phones */
	@media (max-width: 40rem) {
		.page {
			--small: 0.85;
		}
	}

	/* Sits right under the shrunken design; main keeps its full-size layout box */
	.below {
		position: absolute;
		top: calc((100% - var(--h1-gap)) * var(--small) + 2 * var(--gap));
		width: 100%;
		padding-bottom: 4rem;
	}

	.stack {
		position: relative;
		z-index: 1; /* opened cards push tools over the projects */
		width: fit-content;
		display: grid;
		grid-template-columns: repeat(2, auto);
		gap: 1.5rem clamp(0.6rem, 3.5vw, 2.5rem);
		font: 400 clamp(0.65rem, 2.9vw, 0.95rem) / 1.3 'TT Interphases Mono', 'Space Mono', monospace;
		/* text size of the groups with two tools and with three */
		--two: 1;
		--three: 0.9;
		--row-gap: 0.3rem;
	}

	@media (min-width: 22.5rem) {
		.stack {
			grid-template-columns: repeat(3, auto);
		}
	}

	@media (min-width: 56rem) {
		.stack {
			grid-template-columns: repeat(5, auto);
			column-gap: 2rem;
			--two: 1.08;
			--three: 0.88;
			--row-gap: 0.35rem;
		}
	}

	.stack :is(section, ul) {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		align-content: start;
		justify-items: start;
	}

	/* Two tools are exactly as tall as three: the gap between them is what 3 small rows (1.3em)
	   and their gaps leave after 2 logos (1.4em). Headings keep that same gap, so it's balanced. */
	.stack section,
	.stack section > ul {
		gap: calc(3.9em * var(--three) + 2 * var(--row-gap) - 2.8em * var(--two));
	}

	.stack section > ul {
		--size: var(--two);
		--logo: 1.4em;
	}

	/* Three tools: smaller and stacked when all groups share a row, otherwise the third
	   goes in a second column, in line with the group above it */
	@media (min-width: 56rem) {
		.stack section > ul.three {
			--size: var(--three);
			--logo: 1.3em;
			gap: var(--row-gap);
		}
	}

	@media (width < 56rem) {
		.stack section:has(.three),
		.stack section > ul.three {
			grid-column: span 2;
			grid-template-columns: subgrid;
			column-gap: normal;
		}

		.stack section > ul.three {
			grid-template-rows: auto auto;
			grid-auto-flow: column;
		}
	}

	section > ul > li {
		font-size: calc(1em * var(--size));
	}

	h2 {
		margin: 0;
		font: inherit;
		font-weight: 700;
	}

	.tool {
		display: flex;
		align-items: center;
		gap: 0.55em;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
	}

	button.tool {
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.tool svg {
		width: var(--logo);
		height: var(--logo);
	}

	.sign {
		margin-left: -0.2em;
		opacity: 0.5;
	}

	/* Knocked away and invisible, so not something to hover */
	.stack.expanded section {
		pointer-events: none;
	}

	/* Exactly covers the stack: logo and name, what I use, my note, all from one left edge */
	.detail {
		position: absolute;
		inset: 0;
		padding: 0 1.1rem;
		display: grid;
		grid-template: 'logo name' auto 'uses uses' auto 'about about' auto / auto 1fr;
		align-content: center;
		align-items: center;
		justify-items: start;
		gap: 0.8rem 0.65rem;
	}

	.card {
		position: absolute;
		inset: 0;
		contain: strict; /* its edges move every frame; nothing else needs a new layout */
		background: #2a2a2a;
		border-radius: 1.75rem;
		corner-shape: squircle;
	}

	.detail > :not(.card) {
		position: relative;
	}

	.big-logo {
		grid-area: logo;
		width: 1.9rem;
		height: 1.9rem;
	}

	.big-logo svg {
		display: block;
	}

	.detail strong {
		grid-area: name;
		font-size: 1.3em;
	}

	.stack .detail ul {
		grid-area: uses;
		justify-self: stretch;
		/* Always three rows, so everything sits at the same height on every card */
		grid-template-rows: repeat(3, 1.3em);
		grid-auto-flow: column;
		grid-auto-columns: calc(50% - 0.55rem);
		gap: 0.3rem 1.1rem;
	}

	.about {
		grid-area: about;
		max-width: 30.5ch; /* three rows for a note of up to about 80 characters */
		font-size: 0.9em;
		line-height: 1.45;
		color: #b5b5b5;
		text-wrap: balance;
		white-space: pre-line; /* short notes bring their own line breaks */
	}

	/* The narrowest phones, where the stack has only two columns */
	@media (width < 22.5rem) {
		.detail {
			padding: 0 0.9rem;
		}

		/* Too narrow for two columns, but tall enough for one */
		.stack .detail ul {
			grid-template-rows: none;
			grid-auto-flow: row;
			grid-auto-columns: auto;
		}
	}

	@media (min-width: 56rem) {
		.detail {
			/* The same space on both sides of the list */
			grid-template: 'logo name . uses . about' auto / auto auto 1fr auto 1fr auto;
			column-gap: 0.9rem;
		}

		.big-logo {
			width: 3rem;
			height: 3rem;
		}

		.stack .detail ul {
			grid-template-rows: repeat(3, auto);
			grid-auto-columns: auto;
			gap: 0.35rem 1.1rem;
			font-size: 0.9em;
		}

		.about {
			width: 30.5ch; /* so every note starts at the same spot */
		}
	}

	h1 {
		position: relative;
		margin: 0 0 var(--h1-gap);
	}

	/* On touch, tools pushed over the projects can't be tapped, nor on their way back: the tap that
	   closes a card is for what's under them */
	@media (hover: none) {
		.stack .tool {
			transition: pointer-events 0s 0.25s allow-discrete;
		}

		.stack.expanded .tool {
			pointer-events: none;
			transition: none;
		}
	}

	.projects {
		margin-top: 3.5rem;
		display: grid;
		gap: 2.25rem 3rem;
		font: 400 1rem / 1.45 'TT Interphases Mono', 'Space Mono', monospace;
	}

	@media (min-width: 40rem) {
		.projects {
			grid-template-columns: 1fr 1fr;
		}
	}

	.projects h2 {
		margin: 0 0 0.9rem;
		font-size: 1em;
	}

	.projects ul {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 0.9rem;
	}

	.projects a {
		color: inherit;
		font-weight: 700;
		text-underline-offset: 0.25em;
	}

	/* So the swarm can carry them */
	.projects section :is(a, b, small) {
		display: inline-block;
	}

	.projects a:hover {
		text-decoration-color: var(--accent);
	}

	.projects :is(small, div) {
		color: #a3a3a3;
	}

	.projects small {
		margin-left: 0.5em;
		font-size: 0.88em;
	}

	/* Half the gap on each side, so the mouse never falls between two companies */
	.company {
		position: relative;
		margin-block: -0.45rem;
		padding-block: 0.45rem;
		scroll-margin-top: 1.5rem;
	}

	.company button {
		position: relative;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: #a3a3a3;
		font: inherit;
		text-align: left;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.company b {
		color: #fff;
	}

	.company .sign {
		margin-left: 0.4em;
	}

	.chevron {
		position: absolute;
		right: 0;
		top: calc(50% - 0.625rem);
		width: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.75;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: rotate 0.3s cubic-bezier(0.3, 0, 0.1, 1);
	}

	[aria-expanded='true'] > .chevron,
	.collapse > .chevron {
		rotate: 180deg;
	}

	/* Stays in the lower part of the screen for as long as the story goes on */
	.company .collapse {
		position: sticky;
		bottom: 1.5rem;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 0.4rem;
		width: fit-content;
		margin: 1.5rem auto 0;
		padding: 0.55rem 0.9rem 0.55rem 1.1rem;
		border-radius: 2rem;
		background: #fff;
		color: #191919;
		font-weight: 700;
		box-shadow: 0 0.25rem 1.25rem #0008;
	}

	.collapse > .chevron {
		position: static;
	}

	.line {
		display: block;
	}

	.projects .company button small {
		margin: 0;
	}

	@media (min-width: 40rem) {
		.wide {
			grid-column: 1 / -1;
		}

		/* When and where on the right */
		.company button {
			display: flex;
			justify-content: space-between;
			align-items: baseline;
		}

		.company button small {
			line-height: 1.8; /* the same rows as the larger text beside it */
			text-align: right;
		}
	}

	.timeline {
		display: grid;
		grid-template-rows: 0fr;
		visibility: hidden;
		transition: 0.3s cubic-bezier(0.3, 0, 0.1, 1);
		transition-property: grid-template-rows, visibility;
	}

	.timeline.open {
		grid-template-rows: 1fr;
		visibility: visible;
	}

	.fold {
		min-height: 0;
		overflow: hidden;
	}

	.company ol {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 1.1rem;
	}

	.company ol li:first-child {
		margin-top: 0.9rem;
	}

	@media (prefers-reduced-motion: reduce) {
		.timeline {
			transition: none;
		}
	}

	.panel {
		display: none;
	}

	.fold .story {
		font-size: 1rem;
		padding-top: 0.9rem;
	}

	.story h3 {
		margin: 0 0 1rem;
		color: #fff;
		font-size: 1.15em;
		line-height: 1.3;
		text-wrap: balance;
	}

	.story .lead,
	.story :global(.tile),
	.story :global(.chapter) {
		color: #c4c4c4;
	}

	/* Between regular and the headings' bold, which Space Mono doesn't come in */
	.story :global(b) {
		color: #dedede;
		font-weight: 400;
		-webkit-text-stroke: 0.25px;
	}

	.story :global(strong) {
		display: block;
		color: #fff;
	}

	.projects .story .tags,
	.story .tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 1.4rem 0 0;
		padding: 0;
		list-style: none;
		font-size: 0.8em;
	}

	.projects .story .tags li,
	.story .tags li {
		margin: 0;
		padding: 0.25em 0.8em;
		border: 1px solid #555;
		border-radius: 1em;
		color: #c4c4c4;
	}

	.projects .story .tags .skill,
	.story .tags .skill {
		border-color: #2a2a2a;
		background: #2a2a2a;
		color: #fff;
	}

	.stats {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		margin-top: 2.5rem;
	}

	.story :global(.tile) {
		display: block;
		padding: 1.2rem 1.25rem;
		background: #2a2a2a;
		border-radius: 1.25rem;
		corner-shape: squircle;
	}

	.story :global(.tile > strong) {
		margin-bottom: 0.4rem;
	}

	.story .sign {
		margin-left: 0.4em;
	}

	.story .stats strong {
		font-size: 1.6em;
	}

	.projects .story :global(a.tile) {
		font-weight: 400;
	}

	.story :global(a.tile) {
		text-decoration: none;
	}

	.story :global(a.tile:hover) {
		background: #333;
	}

	/* Each job is a dot; its cards hang off the line down to the next one */
	.story :global(.chapter) {
		position: relative;
		display: grid;
		gap: 1rem;
		margin-top: 3.5rem;
		padding-left: clamp(1.75rem, 3vw, 2.5rem);
	}

	.story :global(.chapter .line) {
		margin-top: -1rem;
		font-size: 0.88em;
	}

	.story :global(.chapter::before) {
		content: '';
		position: absolute;
		left: 0;
		top: 0.45em;
		width: 0.5rem;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--accent);
	}

	.story :global(.chapter::after) {
		content: '';
		position: absolute;
		left: calc(0.25rem - 0.5px);
		top: 1.3em;
		bottom: -3.7rem;
		width: 1px;
		background: #555;
	}

	.story :global(.chapter:last-child::after) {
		bottom: 0;
	}

	@media (max-width: 55.99rem) {
		.company .sign {
			display: none; /* the chevron does it */
		}

		.told {
			display: none !important; /* the story has the same timeline, in full */
		}
	}

	@media (min-width: 40rem) and (max-width: 55.99rem) {
		.company button {
			padding-right: 2.25rem;
		}
	}

	@media (min-width: 56rem) {
		.chevron,
		.company .collapse,
		.inline {
			display: none;
		}

		/* Split view: the page, a gap and the story, centred together */
		:global(body) {
			--w: min(48rem, 84vw);
			--between: 4rem;
			--pad: clamp(2.5rem, 26vw - 17.5rem, 11rem); /* the least on either side, more on bigger screens */
			--story: clamp(22rem, 100vw - 2 * var(--pad) - var(--w) - var(--between), 38rem);
			--edge: max(2.5rem, (100vw - var(--w) - var(--between) - var(--story)) / 2);
		}

		.page {
			transition: translate 0.5s cubic-bezier(0.3, 0, 0.1, 1);
		}

		.page.split {
			translate: calc(var(--edge) - (100vw - var(--w)) / 2);
		}

		/* Reaches to the panel, so a mouse between the two still counts as on the company */
		.split .company::after {
			content: '';
			position: absolute;
			inset: 0 -50vw 0 100%;
		}

		.panel {
			display: block;
			position: fixed;
			z-index: 2;
			/* 50% + 50vw: half the page's scrollbar off each side */
			inset: 0 0 0 calc(50% + 50vw - var(--edge) - var(--story) - var(--between));
			box-sizing: border-box;
			overflow-y: auto;
			overscroll-behavior: contain;
			scrollbar-width: thin;
			scrollbar-color: #444 transparent;
			padding: clamp(2.5rem, 9vh, 5rem) 0 3rem var(--between);
			background: linear-gradient(90deg, transparent var(--between), #191919 0);
			font: 400 1.15rem / 1.45 'TT Interphases Mono', 'Space Mono', monospace; /* no smaller than the shrunken subtitle */
			translate: 100%;
			visibility: hidden;
			transition: 0.5s cubic-bezier(0.3, 0, 0.1, 1);
			transition-property: translate, visibility;
		}

		.panel.open {
			translate: none;
			visibility: visible;
		}

		.panel .story {
			width: var(--story);
		}

		.panel h3 {
			font-size: 1.9rem;
		}
	}

	/* No room for both: fade the page out under the panel. Not on wider screens, where the fade shows as a darker strip */
	@media (56rem <= width < 79rem) {
		.panel {
			background: linear-gradient(90deg, transparent, #191919 var(--between));
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.page,
		.panel {
			transition: none;
		}
	}

	/* The dots and the line between them */
	.company ol li {
		position: relative;
		padding-left: 1.4rem;
	}

	.company ol li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0.45em;
		width: 0.5rem;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--accent);
	}

	.company ol li:not(:last-child)::after {
		content: '';
		position: absolute;
		left: calc(0.25rem - 0.5px);
		top: 1.3em;
		bottom: -1.3rem;
		width: 1px;
		background: #555;
	}

	.company ol small {
		display: block;
		margin: 0 0 0.3rem;
	}

	.company ol div {
		padding-left: 1.1em;
		text-indent: -1.1em;
	}

	.company ol div::before {
		content: '- ';
	}

	.projects details {
		grid-column: 1 / -1;
	}

	.projects summary {
		width: fit-content;
		font-weight: 700;
		cursor: pointer;
	}

	.projects summary small {
		font-weight: 400;
	}

	.projects details ul {
		margin-top: 0.9rem;
	}

	details li a {
		display: block;
		width: fit-content;
	}

	.projects details li small {
		margin-left: 0;
	}

	details li small:has(+ small:not(:empty))::after {
		content: ' · ';
	}

	@media (min-width: 40rem) {
		.projects details ul {
			gap: 0.4rem;
		}

		details li {
			display: grid;
			grid-template-columns: 5fr 5fr 3fr;
			gap: 1rem;
			align-items: baseline;
		}

		details li small:has(+ small:not(:empty))::after {
			content: none;
		}
	}

	.projects .live {
		color: var(--accent);
	}

	.name,
	.name :global(svg) {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	p {
		width: fit-content;
		margin: 0;
		font: 400 min(1.85rem, 3.23vw) / 1.32 'TT Interphases Mono', 'Space Mono', monospace;
	}

	p span {
		display: inline-block;
	}

	/* Hidden until the swarm has built it; visible straight away without JS or with reduced motion */
	@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
		main:not(.done) :is(.name, p > span),
		.stack:not(.stacked) :is(h2, .tool > *) {
			opacity: 0;
		}

		.stack:not(.stacked) {
			pointer-events: none;
		}

		.page:not(.raised) .projects {
			visibility: hidden;
		}

		.waiting > :is(h2, summary),
		.waiting > ul > li > :is(a, b, small, div),
		.waiting button :is(b, .line, .sign, .chevron) {
			opacity: 0;
		}

		/* Opening a company would move what's being placed */
		.busy {
			pointer-events: none;
		}

		/* The intro is drawn over fixed positions */
		:global(html:has(.stack:not(.stacked))) {
			overflow: hidden;
			scrollbar-gutter: stable;
		}

		/* Centred until the cursor drags it up */
		.page:not(.raised) {
			align-self: center;
			margin-top: 0;
		}

		/* Full size until the cursor shrinks it */
		main:not(.small) {
			scale: 1;
		}

		main:not(.small) p {
			translate: 0 0;
		}
	}

	b,
	p > span {
		position: relative;
	}

	.underline {
		position: relative;
	}

	.underline::after {
		content: '';
		position: absolute;
		inset: auto 0 0.18em;
		height: 0.1em;
		background: var(--accent);
		clip-path: inset(0 100% 0 0);
	}

	p canvas {
		position: absolute;
		left: 50%;
		bottom: 0.36em; /* the text's baseline */
		width: 0;
		translate: -50% 0;
		image-rendering: pixelated;
		pointer-events: none;
	}

	.pop {
		bottom: 50%;
		translate: -50% 50%;
	}

	.coins {
		left: calc(100% + 0.1em);
		bottom: 0.28em; /* baseline, measured from the line box */
		translate: none;
	}

	.overlay {
		position: fixed;
		z-index: 3; /* over the panel */
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}

	.along {
		position: absolute;
		inset: 0 0 auto;
		height: 100vh;
		overflow: clip visible;
	}

	/* All of it turns orange while it's carried */
	.projects :global([style*='color'] *) {
		color: inherit !important;
	}

	.tiles {
		position: absolute;
		width: 100%;
		height: 100%;
	}

	.box {
		position: absolute;
		box-sizing: border-box;
		border: 1.5px solid var(--accent);
		opacity: 0;
	}

	.box i {
		position: absolute;
		left: -1.5px;
		bottom: calc(100% + 1.5px);
		padding: 2px 6px;
		background: var(--accent);
		color: #191919;
		font: 700 12px/1.3 'Space Mono', monospace;
		white-space: nowrap;
	}

	.fill {
		background: rgb(255 72 0 / 0.12);
	}

	.handle {
		position: absolute;
		width: 9px;
		height: 9px;
		box-sizing: border-box;
		translate: -50% -50%;
		background: #fff;
		border: 1.5px solid var(--accent);
	}

	/* The gap above the subtitle is too tight for a label */
	.box.below i {
		top: calc(100% + 1.5px);
		bottom: auto;
	}

	.cursor {
		position: absolute;
		/* put the arrow's tip on the agent's position */
		left: -2px;
		top: -2px;
		width: 20px;
		height: 22px;
		fill: var(--accent);
		stroke: #fff;
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
</style>
