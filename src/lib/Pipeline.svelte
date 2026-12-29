<script lang="ts">
	const EASE = 'cubic-bezier(0.3, 0, 0.1, 1)';

	// Which of the 100 chunks answer the question, only an illustration
	const relevant = [23, 24, 57, 81];
	const toc = ['Profile', 'Board', 'Finance', 'Taxes'];

	/** Loops an element. The drawings are laid out as they end up, for whoever prefers no motion */
	const loop = (duration: number, frames: Keyframe[]) => (el: Element) => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const animation = el.animate(frames, { duration, iterations: Infinity });
		return () => animation.cancel();
	};

	/** Fades in at one point of the loop and out at another */
	const show = (duration: number, from: number, to = 0.94) =>
		loop(duration, [
			{ opacity: 0 },
			{ opacity: 0, offset: from },
			{ opacity: 1, offset: from + 0.04 },
			{ opacity: 1, offset: to },
			{ opacity: 0, offset: to + 0.04 },
			{ opacity: 0 }
		]);

	/** Turns orange */
	const light = (duration: number, from: number) =>
		loop(duration, [{ fill: '#555' }, { fill: '#555', offset: from }, { fill: '#ff4800', offset: from + 0.03 }, { fill: '#ff4800' }]);

	/** Starts a scene over when it scrolls into view, and stops it outside */
	function inView(svg: Element) {
		const observer = new IntersectionObserver(
			([{ isIntersecting }]) => {
				for (const animation of svg.getAnimations({ subtree: true })) {
					if (isIntersecting) {
						animation.currentTime = 0;
						animation.play();
					} else animation.pause();
				}
			},
			{ threshold: 0.3 }
		);
		observer.observe(svg);
		return () => observer.disconnect();
	}
</script>

{#snippet paper(x: number, y: number, blurry = false)}
	<g transform="translate({x} {y})">
		<rect class="sheet" width="42" height="54" rx="2" />
		<path class="ink" class:blurry d="M8 12h26M8 20h26M8 28h18M8 36h26M8 44h22" />
	</g>
{/snippet}

{#snippet report()}
	<rect class="sheet" x="75" y="10" width="150" height="170" rx="3" />
	<rect class="found" x="87" y="24" width="126" height="26" />
	<rect class="found" x="87" y="62" width="126" height="46" />
	<rect class="found" x="87" y="120" width="126" height="46" />
	<text class="strong" x="94" y="41">Annual report</text>
	<text x="94" y="81">Board members</text>
	<text x="94" y="98">Name, age</text>
	<text x="94" y="139">Income tax</text>
	<text x="94" y="156">Cash paid</text>
{/snippet}

<ol>
	<li class="tile">
		<strong>Scanned PDF</strong>Basically a stack of blurry pictures. A normal extractor gets nothing out of it.
		<svg class="scene" viewBox="0 0 300 130" aria-hidden="true" {@attach inView}>
			<path class="wire" d="M72 55h34M194 55h34" />
			{@render paper(24, 28, true)}
			<g
				{@attach loop(5000, [
					{ transform: 'none' },
					{ transform: 'none', offset: 0.08, easing: EASE },
					{ transform: 'translateX(105px)', offset: 0.3 },
					{ transform: 'translateX(105px)' }
				])}
			>
				{@render paper(24, 28, true)}
			</g>
			<rect
				class="box"
				x="108"
				y="22"
				width="84"
				height="66"
				rx="8"
				{@attach loop(5000, [
					{ stroke: '#555' },
					{ stroke: '#555', offset: 0.27 },
					{ stroke: '#ff4800', offset: 0.31 },
					{ stroke: '#ff4800', offset: 0.42 },
					{ stroke: '#555', offset: 0.46 },
					{ stroke: '#555' }
				])}
			/>
			<text class="mid" x="150" y="59">extractor</text>
			<g {@attach show(5000, 0.46)}>
				<g
					{@attach loop(5000, [
						{ transform: 'translateX(-60px)' },
						{ transform: 'translateX(-60px)', offset: 0.44, easing: EASE },
						{ transform: 'none', offset: 0.54 },
						...[-4, 4, -3, 3, -2, 0].map((x, i) => ({ transform: `translateX(${x}px)`, offset: 0.58 + i * 0.015 })),
						{ transform: 'none' }
					])}
				>
					<rect class="sheet" x="234" y="28" width="42" height="54" rx="2" />
					<path class="error" d="M255 40l14 25h-28z" />
					<path class="mark" d="M255 49v7M255 60v.5" />
				</g>
			</g>
			<text class="mid" x="45" y="112">PDF</text>
			<text class="mid strong" x="255" y="112" {@attach show(5000, 0.56)}>no text</text>
		</svg>
	</li>
	<li class="tile">
		<strong>Docling + OCR</strong>Turns it into a clean .md file with a table of contents, on a rented GPU. Paid with Google Cloud's free $300 credit.
		<svg class="scene" viewBox="0 0 300 190" aria-hidden="true" {@attach inView}>
			<!-- Scan the page -->
			<g opacity="0" {@attach show(9000, 0, 0.42)}>
				<g class="page blurry">{@render report()}</g>
				<g
					class="page clean"
					{@attach loop(9000, [
						{ clipPath: 'inset(0 100% 0 0)' },
						{ clipPath: 'inset(0 100% 0 0)', offset: 0.1 },
						{ clipPath: 'inset(0 0 0 0)', offset: 0.32 },
						{ clipPath: 'inset(0 0 0 0)' }
					])}
				>
					{@render report()}
				</g>
				<g {@attach show(9000, 0.06, 0.32)}>
					<path
						class="beam"
						d="M75 2v186"
						{@attach loop(9000, [
							{ transform: 'none' },
							{ transform: 'none', offset: 0.1 },
							{ transform: 'translateX(150px)', offset: 0.32 },
							{ transform: 'translateX(150px)' }
						])}
					/>
				</g>
			</g>
			<!-- Its table of contents, and the pages under each chapter -->
			<g {@attach show(9000, 0.46)}>
				<rect class="box" x="6" y="10" width="104" height="170" rx="8" />
				<text class="strong" x="18" y="34">Contents</text>
			</g>
			{#each toc as chapter, i}
				{@const y = 60 + i * 32}
				{@const to = 28 + i * 45}
				<text x="18" {y} {@attach show(9000, 0.5 + i * 0.02)}>{i + 1} {chapter}</text>
				<path
					class="branch"
					pathLength="1"
					d="M110 {y - 4}C150 {y - 4} 145 {to} 185 {to}"
					{@attach loop(9000, [
						{ strokeDashoffset: 1 },
						{ strokeDashoffset: 1, offset: 0.6 + i * 0.03, easing: EASE },
						{ strokeDashoffset: 0, offset: 0.68 + i * 0.03 },
						{ strokeDashoffset: 0, opacity: 1, offset: 0.94 },
						{ strokeDashoffset: 0, opacity: 0, offset: 0.98 },
						{ strokeDashoffset: 0, opacity: 0 }
					])}
				/>
				{#each { length: 4 }, j}
					<g {@attach show(9000, 0.67 + i * 0.03 + j * 0.012)}>
						<rect class="sheet" x={191 + j * 27} y={to - 15} width="22" height="30" rx="1.5" />
						<path class="ink" d="M{195 + j * 27} {to - 7}h14m-14 6h14m-14 6h9" />
					</g>
				{/each}
			{/each}
		</svg>
	</li>
	<li class="tile">
		<strong>Tantivy</strong>Splits it in chunks and makes them searchable.
		<svg class="scene" viewBox="0 0 300 160" aria-hidden="true" {@attach inView}>
			{#each { length: 4 }, i}
				{@const x = 18 + i * 72}
				<!-- From one pile in the middle -->
				<g
					{@attach loop(7000, [
						{ transform: `translate(${123 + i * 3 - x}px, ${10 - i * 6}px)`, opacity: 0 },
						{ transform: `translate(${123 + i * 3 - x}px, ${10 - i * 6}px)`, opacity: 1, offset: 0.05 },
						{ transform: `translate(${123 + i * 3 - x}px, ${10 - i * 6}px)`, offset: 0.16, easing: EASE },
						{ transform: 'none', offset: 0.32 },
						{ transform: 'none', opacity: 1, offset: 0.94 },
						{ transform: 'none', opacity: 0, offset: 0.98 },
						{ transform: 'none', opacity: 0 }
					])}
				>
					<g class:match={i === 2}>
						{#each { length: 3 }, j}{@render paper(x + j * 3, 28 - j * 3)}{/each}
					</g>
					{#if i === 2}
						<!-- The same pile unlit, on top until the search finds it -->
						<g
							opacity="0"
							{@attach loop(7000, [{ opacity: 1 }, { opacity: 1, offset: 0.62 }, { opacity: 0, offset: 0.66 }, { opacity: 0 }])}
						>
							{#each { length: 3 }, j}{@render paper(x + j * 3, 28 - j * 3)}{/each}
						</g>
					{/if}
				</g>
			{/each}
			<g {@attach show(7000, 0.4)}>
				<rect class="box" x="78" y="112" width="144" height="30" rx="15" />
				<text
					class="mid"
					x="150"
					y="131"
					{@attach loop(7000, [
						{ clipPath: 'inset(0 100% 0 0)' },
						{ clipPath: 'inset(0 100% 0 0)', offset: 0.43, easing: 'steps(14)' },
						{ clipPath: 'inset(0 0 0 0)', offset: 0.56 },
						{ clipPath: 'inset(0 0 0 0)' }
					])}>board members?</text
				>
			</g>
		</svg>
	</li>
	<li class="tile">
		<strong>AI agents</strong>Turn the question into a search, then only read the chunks that matter. Saved us billions of tokens.
		<svg class="scene" viewBox="0 0 300 214" aria-hidden="true" {@attach inView}>
			<g {@attach show(9000, 0.02)}>
				<rect class="box" x="6" y="6" width="212" height="30" rx="15" />
				<text x="20" y="25">How old is the board?</text>
			</g>
			<g {@attach show(9000, 0.16)}>
				<path class="wire" d="M24 40v12m-4-4 4 4 4-4" />
				<rect class="code" x="6" y="58" width="288" height="30" rx="4" />
				<text
					class="query"
					x="18"
					y="77"
					{@attach loop(9000, [
						{ clipPath: 'inset(0 100% 0 0)' },
						{ clipPath: 'inset(0 100% 0 0)', offset: 0.2, easing: 'steps(33)' },
						{ clipPath: 'inset(0 0 0 0)', offset: 0.38 },
						{ clipPath: 'inset(0 0 0 0)' }
					])}>section:board AND (age OR born)</text
				>
			</g>
			<g {@attach show(9000, 0.02)}>
				{#each { length: 100 }, i}
					{@const hit = relevant.indexOf(i)}
					<rect
						class={['chunk', hit >= 0 && 'match']}
						x={6 + (i % 25) * 11.6}
						y={106 + Math.floor(i / 25) * 14}
						width="9.6"
						height="12"
						rx="1"
						{@attach hit >= 0 && light(9000, 0.46 + hit * 0.05)}
					/>
				{/each}
			</g>
			<g {@attach show(9000, 0.72)}>
				<rect class="answer" x="138" y="176" width="156" height="30" rx="15" />
				<text class="strong mid" x="216" y="195">57, on average</text>
			</g>
		</svg>
	</li>
	<li class="tile">
		<strong>Gemini</strong>If a scan was still too poor, it just looked at the page itself. One more box filled.
		<svg class="scene" viewBox="0 0 300 130" aria-hidden="true" {@attach inView}>
			{#each [22, 230] as x, side}
				{#each { length: 3 }, j}{@render paper(x + j * 3, 41 - j * 3, true)}{/each}
				<rect class="look" x={x + 6} y="35" width="42" height="54" rx="2" opacity="0" {@attach show(6000, side ? 0.55 : 0.14, side ? 0.84 : 0.4)} />
			{/each}
			<g
				class="eye"
				{@attach loop(6000, [
					{ transform: 'none' },
					{ transform: 'none', offset: 0.44 },
					{ transform: 'scaleY(0.05)', offset: 0.47 },
					{ transform: 'none', offset: 0.5 },
					{ transform: 'none' }
				])}
			>
				<path class="white" d="M100 65Q150 15 200 65Q150 115 100 65z" />
				<g
					{@attach loop(6000, [
						{ transform: 'none' },
						{ transform: 'none', offset: 0.06, easing: EASE },
						{ transform: 'translateX(-22px)', offset: 0.14 },
						{ transform: 'translateX(-22px)', offset: 0.47, easing: EASE },
						{ transform: 'translateX(22px)', offset: 0.55 },
						{ transform: 'translateX(22px)', offset: 0.88, easing: EASE },
						{ transform: 'none', offset: 0.96 },
						{ transform: 'none' }
					])}
				>
					<circle class="iris" cx="150" cy="65" r="17" />
					<circle class="pupil" cx="150" cy="65" r="7" />
				</g>
			</g>
		</svg>
	</li>
</ol>

<style>
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li + li {
		position: relative;
		margin-top: 2.1rem;
	}

	li + li::before {
		content: '↓';
		position: absolute;
		inset: -1.88rem 0 auto;
		text-align: center;
		color: var(--accent);
	}

	.scene {
		display: block;
		box-sizing: border-box;
		width: 100%;
		margin-top: 1.1rem;
		padding: 1.25rem clamp(0.5rem, 4%, 2.5rem);
		background: #1f1f1f;
		border-radius: 0.75rem;
	}

	text {
		fill: #c4c4c4;
		font-size: 12px; /* grows with the drawing */
	}

	@media (width < 79rem) {
		text {
			font-size: 14px;
		}
	}

	.strong {
		fill: #fff;
		font-weight: 700;
	}

	.mid {
		text-anchor: middle;
	}

	.sheet {
		fill: #8a8a8a;
		stroke: #1f1f1f;
	}

	.ink {
		fill: none;
		stroke: #444;
		stroke-width: 2;
	}

	.blurry {
		filter: blur(1.2px);
	}

	.box {
		fill: #2a2a2a;
		stroke: #555;
	}

	.wire,
	.branch {
		fill: none;
		stroke: #777;
	}

	.wire {
		stroke-dasharray: 3 3;
	}

	.branch {
		stroke: var(--accent);
		stroke-dasharray: 1;
	}

	.error,
	.iris,
	.answer {
		fill: var(--accent);
	}

	.mark {
		stroke: #fff;
		stroke-width: 2.5;
		stroke-linecap: round;
	}

	.found {
		fill: none;
		stroke: #555;
	}

	.page.blurry text {
		fill: #333;
	}

	.clean .sheet {
		fill: #1f1f1f;
		stroke: #555;
	}

	.clean .found {
		stroke: var(--accent);
	}

	.beam {
		stroke: var(--accent);
		stroke-width: 2;
	}

	.match .sheet,
	.chunk.match {
		fill: var(--accent);
	}

	.match .ink {
		stroke: #fff;
	}

	.chunk {
		fill: #555;
	}

	.code {
		fill: #111;
		stroke: #444;
	}

	.query {
		fill: var(--accent);
	}

	.look {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2.5;
	}

	.eye {
		transform-box: fill-box;
		transform-origin: center;
	}

	.white {
		fill: #e5e5e5;
	}

	.pupil {
		fill: #191919;
	}
</style>
