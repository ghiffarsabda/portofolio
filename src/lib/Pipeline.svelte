<script lang="ts">
	import deepseek from '#lib/assets/deepseek.svg';
	import docling from '#lib/assets/docling.svg';
	import { stack } from '#lib/stack.ts';

	let { brief = false }: { brief?: boolean } = $props();

	const python = stack.flatMap(({ tools }) => tools).find(({ name }) => name === 'Python')!;

	const EASE = 'cubic-bezier(0.3, 0, 0.1, 1)';

	// Which of the 100 chunks answer the question, and who is on them. Made up, but 57 is their average
	const relevant = [
		{ index: 28, name: 'Budi', age: 52 },
		{ index: 62, name: 'Siti', age: 58 },
		{ index: 46, name: 'Agus', age: 61 }
	];
	const AGENT = 12000;
	// What the two bad scans say, made up as well
	const scans = [
		['Revenue', '4.2T', 'Profit', '310B'],
		['Staff', '1,204', 'Board', '7']
	];
	const toc = [
		['Profile', '1-5'],
		['Governance', '6-48'],
		['Financials', '49-96']
	];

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

	/** Fades in, and leaves to the right */
	const swoosh = (duration: number, from: number, to: number) =>
		loop(duration, [
			{ opacity: 0, transform: 'none' },
			{ opacity: 0, offset: from },
			{ opacity: 1, offset: from + 0.04 },
			{ transform: 'none', offset: to, easing: 'ease-in' },
			{ transform: 'translateX(330px)', offset: to + 0.03 },
			{ opacity: 1, transform: 'translateX(330px)' }
		]);

	/** Turns orange */
	const light = (duration: number, from: number) =>
		loop(duration, [{ fill: '#555' }, { fill: '#555', offset: from }, { fill: '#ff4800', offset: from + 0.03 }, { fill: '#ff4800' }]);

	// The conveyor belt moves whatever is on it in four goes, and stands still in between
	// (714 around and 294 a round are both a whole number of treads)
	const BELT = 6500;
	const GOES = [0, 0.16, 0.28, 0.42, 0.56, 0.7, 0.92, 1];
	const roll = (xs: number[], frame = (x: number): Keyframe => ({ transform: `translateX(${x}px)` })) =>
		loop(
			BELT,
			GOES.map((offset, i) => ({ ...frame(xs[Math.ceil(i / 2)]), offset, easing: EASE }))
		);

	const shake = (from: number, size: number, duration = BELT) =>
		loop(duration, [
			{ transform: 'none' },
			...[0, -1, 1, -1, 1, -0.7, 0.7, 0].map((x, i) => ({ transform: `translateX(${x * size}px)`, offset: from + i * 0.012 })),
			{ transform: 'none' }
		]);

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

{#snippet scan(x: number, lines: string[])}
	{#each lines as line, i}
		<text class:printed={i % 2} class="faint" {x} y={[42, 59, 87, 104][i]}>{line}</text>
	{/each}
{/snippet}

{#snippet chunk(x: number, y: number)}
	<g transform="translate({x} {y})">
		{#each { length: 6 }, i}<path class="sheet" d="M8 {17.5 - i * 3.5}h32l-8 14h-32z" />{/each}
		<path class="ink" d="M11 4h20M9 7.5h20M7 11h13" />
	</g>
{/snippet}

{#snippet contents()}
	<rect class="sheet" x="6" y="10" width="156" height="170" rx="3" />
	<text class="strong mid" x="84" y="42">Table of Contents</text>
	{#each toc as [chapter, pages], i}
		<text x="20" y={80 + i * 36}>{chapter}</text>
		<text class="end" x="148" y={80 + i * 36}>{pages}</text>
	{/each}
{/snippet}

<ol>
	<li class="tile">
		<strong>Scanned PDF</strong>{@html brief ? `Basically <b>a stack of blurry pictures</b>.` : `Basically <b>a stack of blurry pictures</b>. <b>A normal extractor gets nothing</b> out of it.`}
		<svg class="scene belt" viewBox="-60 -8 420 154" aria-hidden="true" {@attach inView}>
			<rect class="box" x="-24" y="86" width="348" height="16" rx="8" />
			{#each { length: 12 }, i}<circle class="roller" cx={-16 + (i * 332) / 11} cy="94" r="4.5" />{/each}
			<path
				class="tread"
				pathLength="714"
				d="M-16 86h332a8 8 0 0 1 0 16h-332a8 8 0 0 1 0-16z"
				{@attach roll([0, -42, -147, -252, -294], (x) => ({ strokeDashoffset: x }))}
			/>
			<!-- In: rolls up, waits to be read, goes into the machine -->
			<g {@attach roll([-42, 0, 105, 105, 105])}>
				<g {@attach show(BELT, 0)}>
					<path class="pdf" d="M27 30h26l13 13v38a3 3 0 0 1-3 3h-36a3 3 0 0 1-3-3v-48a3 3 0 0 1 3-3z" />
					<path class="fold" d="M53 30l13 13h-10a3 3 0 0 1-3-3z" />
					<text class="strong mid" x="45" y="68">PDF</text>
				</g>
			</g>
			<!-- Out: an empty page, that then leaves for the next file -->
			<g {@attach roll([-105, -105, -105, 0, 42])}>
				<g {@attach show(BELT, 0.5, 0.95)}>
					<g {@attach shake(0.72, 4)}>
						<rect class="sheet" x="234" y="30" width="42" height="54" rx="3" />
						<path class="error" d="M255 42l14 25h-28z" />
						<path class="mark" d="M255 51v7M255 62v.5" />
					</g>
				</g>
			</g>
			<g {@attach shake(0.45, 1.5)}>
				<path class="machine" d="M102 11l-8.3-7.6q-3.7-3.4 1.3-3.4h110q5 0 1.3 3.4l-8.3 7.6v96l8.3 7.6q3.7 3.4-1.3 3.4h-110q-5 0-1.3-3.4l8.3-7.6z" />
				<text class="mid strong" x="150" y="86">extractor</text>
				<g transform="translate(132 28) scale({36 / 24})">
					<!-- Switches on while there's a file inside -->
					<g
						class="off"
						{@attach loop(BELT, [
							{ filter: 'grayscale(1)' },
							{ filter: 'grayscale(1)', offset: 0.32 },
							{ filter: 'grayscale(0)', offset: 0.35 },
							{ filter: 'grayscale(0)', offset: 0.58 },
							{ filter: 'grayscale(1)', offset: 0.61 },
							{ filter: 'grayscale(1)' }
						])}
					>
						<path fill={python.color} d={python.icon} />
						{#each python.more ?? [] as [fill, d]}<path {fill} {d} />{/each}
					</g>
				</g>
			</g>
			<text class="mid" x="45" y="136" {@attach show(BELT, 0.06, 0.38)}>report.pdf</text>
			<text class="mid strong" x="255" y="136" {@attach show(BELT, 0.7, 0.9)}>no text</text>
		</svg>
	</li>
	<li class="tile">
		<strong>Docling + OCR</strong>{@html brief ? `<b>Turns it into clean text</b> with a table of contents.` : `<b>Turns it into a clean .md file</b> with a table of contents, on a rented GPU. <b>Paid with Google Cloud's free $300 credit.</b>`}
		<svg class="scene toc" viewBox="0 -20 300 210" aria-hidden="true" {@attach inView}>
			<!-- Scanned in the middle, then moves over for its chapters -->
			<g
				{@attach loop(4500, [
					{ transform: 'translateX(66px)' },
					{ transform: 'translateX(66px)', offset: 0.2, easing: EASE },
					{ transform: 'none', offset: 0.29 },
					{ transform: 'none' }
				])}
			>
				<g class="page blurry" opacity="0" {@attach show(4500, 0, 0.17)}>{@render contents()}</g>
				<g {@attach show(4500, 0)}>
					<g
						class="clean"
						{@attach loop(4500, [
							{ clipPath: 'inset(0 100% 0 0)' },
							{ clipPath: 'inset(0 100% 0 0)', offset: 0.06 },
							{ clipPath: 'inset(0 0 0 0)', offset: 0.16 },
							{ clipPath: 'inset(0 0 0 0)' }
						])}
					>
						{@render contents()}
					</g>
				</g>
				<g opacity="0" {@attach show(4500, 0.02, 0.16)}>
					<g
						{@attach loop(4500, [
							{ transform: 'none' },
							{ transform: 'none', offset: 0.06 },
							{ transform: 'translateX(156px)', offset: 0.16 },
							{ transform: 'translateX(156px)' }
						])}
					>
						<path class="beam" d="M6 2v186" />
						<image href={docling} x="-7" y="-20" width="26" height="27" />
					</g>
				</g>
			</g>
			<!-- Chapter by chapter: its row, then its pages -->
			{#each toc as [chapter], i}
				{@const from = 0.32 + i * 0.13}
				{@const row = 76 + i * 36}
				{@const top = 8 + i * 60}
				<rect class="row" x="12" y={row - 13} width="144" height="26" {@attach show(4500, from)} />
				<path
					class="branch"
					pathLength="1"
					d="M156 {row}C174 {row} 166 {top + 33} 182 {top + 33}"
					{@attach loop(4500, [
						{ strokeDashoffset: 1 },
						{ strokeDashoffset: 1, offset: from + 0.03, easing: EASE },
						{ strokeDashoffset: 0, offset: from + 0.08 },
						{ strokeDashoffset: 0, opacity: 1, offset: 0.94 },
						{ strokeDashoffset: 0, opacity: 0, offset: 0.98 },
						{ strokeDashoffset: 0, opacity: 0 }
					])}
				/>
				<image href={docling} x="180" y={top + 23} width="19" height="20" {@attach show(4500, from + 0.06)} />
				<text class="strong" x="203" y={top + 10} {@attach show(4500, from + 0.06)}>{chapter}</text>
				{#each { length: 4 }, j}
					<g {@attach show(4500, from + 0.07 + j * 0.012)}>
						<rect class="sheet" x={203 + j * 24} y={top + 18} width="21" height="30" rx="1.5" />
						<path class="ink" d="M{207 + j * 24} {top + 26}h13m-13 6h13m-13 6h8" />
					</g>
				{/each}
			{/each}
		</svg>
	</li>
	<li class="tile">
		<strong>Tantivy</strong>{@html brief ? `<b>Makes it searchable</b>, in chunks.` : `Splits it in chunks and <b>makes them searchable</b>.`}
		<svg class="scene tantivy" viewBox="0 0 300 172" aria-hidden="true" {@attach inView}>
			<!-- Up, to make room for the search, and back down -->
			<g
				{@attach loop(6000, [
					{ transform: 'translateY(36px)' },
					{ transform: 'translateY(36px)', offset: 0.31, easing: EASE },
					{ transform: 'none', offset: 0.37 },
					{ transform: 'none', offset: 0.82, easing: EASE },
					{ transform: 'translateY(36px)', offset: 0.87 },
					{ transform: 'translateY(36px)' }
				])}
			>
				<!-- One pile, thrown to the sides from the top and stacked again from the bottom, which is drawn first -->
				{#each [2, 1, 3, 0] as i, level}
					{@const x = 42 + i * 72}
					{@const at = 0.08 + (3 - level) * 0.05}
					{@const back = 0.86 + level * 0.03}
					{@const side = i < 2 ? -1 : 1}
					{@const piled = `translate(${150 - x}px, ${level * -21}px)`}
					<g
						class="thrown"
						{@attach loop(6000, [
							{ transform: piled },
							{ transform: piled, offset: at, easing: 'ease-out' },
							{ transform: `translate(${(150 - x) / 2}px, ${level * -21 - 20}px) rotate(${side * 20}deg)`, offset: at + 0.022, easing: 'ease-in' },
							{ transform: 'none', offset: at + 0.045, easing: 'ease-out' },
							{ transform: 'translateY(-4px)', offset: at + 0.055, easing: 'ease-in' },
							{ transform: 'none', offset: at + 0.065 },
							{ transform: 'none', offset: back, easing: 'ease-out' },
							{ transform: `translate(${(150 - x) / 2}px, ${level * -21 - 12}px) rotate(${side * 12}deg)`, offset: back + 0.02, easing: 'ease-in' },
							{ transform: piled, offset: back + 0.04 },
							{ transform: piled }
						])}
					>
						<g {@attach i === 2 && shake(0.48, 4, 6000)}>
							<g class:match={i === 2}>{@render chunk(x - 20, 70)}</g>
							{#if i === 2}
								<!-- The same chunk unlit, on top until the search finds it -->
								<g
									opacity="0"
									{@attach loop(6000, [
										{ opacity: 1 },
										{ opacity: 1, offset: 0.45 },
										{ opacity: 0, offset: 0.48 },
										{ opacity: 0, offset: 0.78 },
										{ opacity: 1, offset: 0.82 },
										{ opacity: 1 }
									])}
								>
									{@render chunk(x - 20, 70)}
								</g>
							{/if}
						</g>
					</g>
					<text class="mid strong" {x} y="62" {@attach show(6000, at + 0.04, 0.8)}>25K</text>
				{/each}
				<!-- What's left on the pile -->
				{#each ['100K tokens', '75K', '50K', '25K'] as left, thrown}
					{@const at = 0.04 + thrown * 0.05}
					<text
						class="mid strong"
						x="150"
						y={-1 + thrown * 21}
						opacity="0"
						{@attach loop(6000, [
							{ opacity: thrown ? 0 : 1 },
							{ opacity: thrown ? 0 : 1, offset: at },
							{ opacity: 1, offset: at },
							{ opacity: 1, offset: at + 0.05 },
							{ opacity: 0, offset: at + 0.05 },
							{ opacity: 0, offset: 0.96 },
							{ opacity: thrown ? 0 : 1, offset: 0.99 },
							{ opacity: thrown ? 0 : 1 }
						])}>{left}</text
					>
				{/each}
			</g>
			<g {@attach show(6000, 0.34, 0.78)}>
				<rect class="box" x="78" y="128" width="144" height="30" rx="15" />
				<text
					class="mid"
					x="150"
					y="147"
					{@attach loop(6000, [
						{ clipPath: 'inset(0 100% 0 0)' },
						{ clipPath: 'inset(0 100% 0 0)', offset: 0.36, easing: 'steps(14)' },
						{ clipPath: 'inset(0 0 0 0)', offset: 0.44 },
						{ clipPath: 'inset(0 0 0 0)' }
					])}>board members?</text
				>
			</g>
			<g {@attach show(6000, 0.49, 0.78)}>
				<text class="end strong" x="152" y="20">somewhere here</text>
				<text class="end" x="152" y="35">top-k = 1</text>
				<path class="pointer" d="M158 16C178 14 186 23 186 46M180.5 40.5L186 46.5L191.5 40.5" />
			</g>
		</svg>
	</li>
	<li class="tile">
		<strong>AI agents</strong>{@html brief ? `<b>Only read the chunks that matter.</b> <b>Saved</b> us <b>billions of tokens</b>.` : `Turn the question into a search, then <b>only read the chunks that matter</b>. <b>Saved</b> us <b>billions of tokens</b>.`}
		<svg class="scene agents" viewBox="0 0 300 194" aria-hidden="true" {@attach inView}>
			<!-- The question in the middle, then up for the query, then both up for the chunks, and back -->
			<g
				{@attach loop(AGENT, [
					{ transform: 'translateY(80px)' },
					{ transform: 'translateY(80px)', offset: 0.06, easing: EASE },
					{ transform: 'translateY(61px)', offset: 0.09 },
					{ transform: 'translateY(61px)', offset: 0.158, easing: EASE },
					{ transform: 'none', offset: 0.195 },
					{ transform: 'none', offset: 0.97, easing: EASE },
					{ transform: 'translateY(80px)' }
				])}
			>
				<g
					{@attach loop(AGENT, [
						{ transform: 'translateX(38px)' },
						{ transform: 'translateX(38px)', offset: 0.06, easing: EASE },
						{ transform: 'none', offset: 0.09 },
						{ transform: 'none', offset: 0.97, easing: EASE },
						{ transform: 'translateX(38px)' }
					])}
				>
					<rect class="box" x="6" y="2" width="212" height="30" rx="15" />
					<text class="mid" x="112" y="21">How old is the board?</text>
				</g>
				<g {@attach swoosh(AGENT, 0.083, 0.945)}>
					<path class="pointer gray" d="M17 36v19h9m-3.5-3.5 3.5 3.5-3.5 3.5" />
					<rect class="code" x="30" y="40" width="264" height="30" rx="15" />
					<text
						class="query mid"
						x="162"
						y="59"
						{@attach loop(AGENT, [
							{ clipPath: 'inset(0 100% 0 0)' },
							{ clipPath: 'inset(0 100% 0 0)', offset: 0.097, easing: 'steps(30)' },
							{ clipPath: 'inset(0 0 0 0)', offset: 0.142 },
							{ clipPath: 'inset(0 0 0 0)' }
						])}>section:board AND (age OR born)</text
					>
				</g>
			</g>
			<g transform="translate(0 4)">
				<!-- Every chunk, scanned -->
				<g opacity="0" {@attach show(AGENT, 0.18, 0.381)}>
					{#each { length: 100 }, i}
						{@const hit = relevant.findIndex(({ index }) => index === i)}
						{@const at = 0.21 + (((i % 25) + 0.5) / 25) * 0.1}
						<!-- Lit as the scan passes, each with a single jolt -->
						<g
							{@attach hit >= 0 &&
								loop(AGENT, [
									{ transform: 'none' },
									{ transform: 'none', offset: at },
									{ transform: 'translateX(-3px)', offset: at + 0.007 },
									{ transform: 'translateX(3px)', offset: at + 0.02 },
									{ transform: 'none', offset: at + 0.027 },
									{ transform: 'none' }
								])}
						>
							<rect
								class="chunk"
								x={6 + (i % 25) * 11.6}
								y={96 + Math.floor(i / 25) * 14}
								width="9.6"
								height="12"
								rx="1"
								{@attach hit >= 0 && light(AGENT, at)}
							/>
						</g>
					{/each}
					<g {@attach show(AGENT, 0.187, 0.31)}>
						<path
							class="beam"
							d="M4 88v70"
							{@attach loop(AGENT, [
								{ transform: 'none' },
								{ transform: 'none', offset: 0.21 },
								{ transform: 'translateX(292px)', offset: 0.31 },
								{ transform: 'translateX(292px)' }
							])}
						/>
					</g>
				</g>
				<!-- The three that matter, opened up -->
				{#each relevant as { index, name, age }, i}
					{@const x = 56 + i * 94}
					{@const at = 0.476 + i * 0.06}
					{@const closed = `translate(${10.8 + (index % 25) * 11.6 - x}px, ${Math.floor(index / 25) * 14 - 28}px) scale(0.12)`}
					<g
						class="doc"
						opacity="0"
						{@attach loop(AGENT, [
							{ transform: closed, opacity: 0 },
							{ transform: closed, opacity: 0, offset: 0.369 },
							{ transform: closed, opacity: 1, offset: 0.373, easing: EASE },
							{ transform: 'none', opacity: 1, offset: 0.418 },
							{ transform: 'none', opacity: 1, offset: 0.69, easing: 'ease-in' },
							{ transform: 'scale(0)', opacity: 1, offset: 0.72 },
							{ transform: 'scale(0)', opacity: 0, offset: 0.72 },
							{ transform: 'scale(0)', opacity: 0 }
						])}
					>
						<rect class="sheet" x={x - 40} y="80" width="80" height="100" rx="3" />
						<rect class="photo" x={x - 18} y="88" width="36" height="40" />
						<circle class="person" cx={x} cy="102" r="7" />
						<path class="person" d="M{x - 13} 128c0-20 26-20 26 0z" />
						<text class="mid printed" {x} y="146">{name}</text>
						<text class="mid printed" {x} y="167">Age {age}</text>
						<!-- Drawn around the age, then gone before the next one starts -->
						<rect
							class="row"
							x={x - 32}
							y="152"
							width="64"
							height="22"
							pathLength="1"
							stroke-dasharray="1"
							opacity="0"
							{@attach loop(AGENT, [
								{ strokeDashoffset: 1, opacity: 0 },
								{ strokeDashoffset: 1, opacity: 0, offset: at },
								{ strokeDashoffset: 1, opacity: 1, offset: at, easing: 'ease-in-out' },
								{ strokeDashoffset: 0, opacity: 1, offset: at + 0.04 },
								{ strokeDashoffset: 0, opacity: 1, offset: at + 0.048 },
								{ strokeDashoffset: 0, opacity: 0, offset: at + 0.06 },
								{ strokeDashoffset: 0, opacity: 0 }
							])}
						/>
					</g>
				{/each}
				<!-- And the answer, typed out -->
				<g {@attach swoosh(AGENT, 0.715, 0.93)}>
					<image href={deepseek} x="72" y="122" width="22" height="16" />
					<text
						class="answer"
						x="106"
						y="134.5"
						textLength="112"
						{@attach loop(AGENT, [
							{ clipPath: 'inset(0 100% 0 0)' },
							{ clipPath: 'inset(0 100% 0 0)', offset: 0.741, easing: 'steps(14)' },
							{ clipPath: 'inset(0 0 0 0)', offset: 0.793 },
							{ clipPath: 'inset(0 0 0 0)' }
						])}>57 on average.</text
					>
					<g
						{@attach loop(AGENT, [
							{ transform: 'translateX(-112px)' },
							{ transform: 'translateX(-112px)', offset: 0.741, easing: 'steps(14)' },
							{ transform: 'none', offset: 0.793 },
							{ transform: 'none' }
						])}
					>
						<rect
							class="caret"
							x="221"
							y="123"
							width="7"
							height="14"
							{@attach loop(900, [{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }])}
						/>
					</g>
				</g>
			</g>
		</svg>
	</li>
	<li class="tile">
		<strong>Gemini</strong>{@html brief ? `<b>Still too blurry?</b> It just <b>looks at the page</b>.` : `<b>If a scan was still too poor, it</b> just <b>looked at the page itself</b>. One more box filled.`}
		<svg class="scene gemini" viewBox="0 0 300 150" aria-hidden="true" {@attach inView}>
			{#each scans as lines, side}
				{@const x = side ? 210 : 6}
				{@const from = side ? 0.51 : 0.1}
				{@const to = side ? 0.88 : 0.46}
				{#each { length: 3 }, j}
					<rect class="sheet" x={x + j * 3} y={28 - j * 3} width="78" height="104" rx="3" />
				{/each}
				<!-- Blurry, until the eye is on it -->
				<g
					class="smudged"
					opacity={side}
					{@attach loop(6000, [
						{ opacity: 1 },
						{ opacity: 1, offset: from },
						{ opacity: 0, offset: from + 0.04 },
						{ opacity: 0, offset: to },
						{ opacity: 1, offset: to + 0.04 },
						{ opacity: 1 }
					])}
				>
					{@render scan(x + 14, lines)}
				</g>
				<g opacity={1 - side} {@attach show(6000, from, to)}>
					{@render scan(x + 14, lines)}
					<rect class="look" x={x + 6} y="22" width="78" height="104" rx="3" />
				</g>
			{/each}
			<clipPath id="lids"><path d="M104 75Q150 25 196 75Q150 125 104 75z" /></clipPath>
			<g
				class="eye"
				{@attach loop(6000, [
					{ transform: 'none' },
					{ transform: 'none', offset: 0.45 },
					{ transform: 'scaleY(0.05)', offset: 0.48 },
					{ transform: 'none', offset: 0.51 },
					{ transform: 'none' }
				])}
			>
				<path class="white" d="M104 75Q150 25 196 75Q150 125 104 75z" />
				<g clip-path="url(#lids)">
					<g
						style:transform="translateX(-20px)"
						{@attach loop(6000, [
							{ transform: 'none' },
							{ transform: 'none', offset: 0.05, easing: EASE },
							{ transform: 'translateX(-20px)', offset: 0.13 },
							{ transform: 'translateX(-20px)', offset: 0.46, easing: EASE },
							{ transform: 'translateX(20px)', offset: 0.54 },
							{ transform: 'translateX(20px)', offset: 0.88, easing: EASE },
							{ transform: 'none', offset: 0.96 },
							{ transform: 'none' }
						])}
					>
						<circle class="iris" cx="150" cy="75" r="17" />
						<circle class="pupil" cx="150" cy="75" r="7" />
					</g>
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

	.belt {
		padding-inline: 0; /* the drawing has its own */
	}

	.tread {
		fill: none;
		stroke: #8a8a8a;
		stroke-width: 3;
		stroke-dasharray: 10 4;
	}

	.roller {
		fill: #555;
	}

	.machine {
		fill: #505050;
		stroke: #8a8a8a;
	}

	.off {
		filter: grayscale(1);
	}

	.pdf {
		fill: #e02d2d;
	}

	.fold {
		fill: #ff8a80;
	}

	text {
		fill: #c4c4c4;
		font-size: 12px; /* grows with the drawing */
	}

	@media (width < 79rem) {
		text {
			font-size: 14px;
		}

		.belt text {
			font-size: 16px;
		}

		.toc text,
		.agents .query {
			font-size: 13px;
		}
	}

	.strong {
		fill: #fff;
		font-weight: 700;
	}

	.mid {
		text-anchor: middle;
	}

	.end {
		text-anchor: end;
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
	.caret {
		fill: var(--accent);
	}

	.mark {
		stroke: #fff;
		stroke-width: 2.5;
		stroke-linecap: round;
	}

	.row {
		fill: none;
		stroke: var(--accent);
		stroke-width: 1.5;
	}

	.page.blurry text {
		fill: #333;
	}

	.clean .sheet {
		fill: #1f1f1f;
		stroke: #555;
	}

	.beam {
		stroke: var(--accent);
		stroke-width: 2;
	}

	.pointer {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.pointer.gray {
		stroke: #8a8a8a;
		stroke-width: 1.5;
	}

	.match .sheet {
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

	.photo {
		fill: #b5b5b5;
	}

	.person {
		fill: #5a5a5a;
	}

	.printed {
		fill: #191919;
		font-weight: 700;
	}

	.agents {
		overflow: visible;
		clip-path: inset(0 round 0.75rem); /* things leave past the edge of the card */
	}

	.agents .row {
		stroke: #fff;
	}

	.agents .answer {
		fill: #fff;
		font-size: 13px;
	}

	.gemini .faint {
		fill: #333;
	}

	.gemini .printed {
		fill: #111;
	}

	.smudged {
		filter: blur(3px);
	}

	.look {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2.5;
	}

	.thrown,
	.doc,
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
