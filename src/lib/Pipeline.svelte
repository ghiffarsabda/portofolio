<script lang="ts">
	// The pages out of 100 the AI reads, only an illustration. The cursor's keyframes stop at these
	const read = [23, 24, 57, 81];
</script>

{#snippet report()}
	<b># Annual report</b><br /><b>## Board members</b><br />- Name, age, experience
{/snippet}

<ol>
	<li class="tile">
		<strong>Scanned PDF</strong>Basically a stack of blurry pictures.
		<div class="scene" aria-hidden="true">
			{#each [-9, 4, -3, 7] as tilt, i}<div class="scan" style:rotate="{tilt}deg" style:--i={i}></div>{/each}
		</div>
	</li>
	<li class="tile">
		<strong>Docling + OCR</strong>Turns it into a clean .md file, on a rented GPU. Paid with Google Cloud's free $300 credit.
		<div class="scene" aria-hidden="true">
			<div class="ocr">
				<div class="blurry">{@render report()}</div>
				<div class="clean">{@render report()}</div>
				<div class="beam"></div>
			</div>
		</div>
	</li>
	<li class="tile">
		<strong>Tantivy</strong>Splits it in chunks and makes them searchable.
		<div class="scene" aria-hidden="true">
			<div class="chunks">
				{#each { length: 8 }, i}<div class:hit={i === 2 || i === 5} style:--x={1.5 - (i % 4)} style:--y={i < 4 ? 0.5 : -0.5}></div>{/each}
			</div>
			<div class="query">board members?</div>
		</div>
	</li>
	<li class="tile">
		<strong>AI agents</strong>Plan the search, then only read the chunks they need.
		<div class="pages" aria-hidden="true">
			{#each { length: 100 }, i}<i class={read.includes(i) && `read p${i}`}></i>{/each}
			<div class="agent"><svg viewBox="0 0 20 22"><path d="M2 2v15.5l4.3-3.8 2.9 6.3 3-1.4-2.8-6.1H15z" /></svg></div>
		</div>
		A 100-page report, and what the AI actually reads. Saved us billions of tokens.
	</li>
	<li class="tile">
		<strong>One more box filled</strong>And if the scan was too poor, Gemini looked at the page itself.
		<div class="scene" aria-hidden="true">
			<div class="table">{#each { length: 30 }, i}<i class:last={i === 17}></i>{/each}</div>
		</div>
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
		position: relative;
		height: 8rem;
		margin-top: 1.1rem;
		display: grid;
		place-content: center;
		justify-items: center;
		background: #1f1f1f;
		border-radius: 0.75rem;
		content-visibility: auto; /* no animating off screen */
	}

	/* Everything below is styled as it ends up; the keyframes only say where it came from */
	.scan {
		grid-area: 1 / 1;
		width: 4rem;
		height: 5.2rem;
		translate: calc((var(--i) - 1.5) * 1.1rem);
		background: #8a8a8a;
		border: 1px solid #1f1f1f;
	}

	.scan::before {
		content: '';
		display: block;
		height: 100%;
		background: repeating-linear-gradient(#444 0 3px, transparent 3px 9px) center / 70% 75% no-repeat;
		filter: blur(1.5px);
	}

	.ocr {
		position: relative;
		font-size: min(0.88em, 3.6vw);
		white-space: nowrap;
	}

	.ocr > div {
		padding: 0.75rem 1rem;
	}

	.blurry {
		background: #8a8a8a;
		color: #333;
		filter: blur(1.5px);
	}

	.clean {
		position: absolute;
		inset: 0;
		background: #1f1f1f;
	}

	.clean b {
		color: #fff;
	}

	.ocr > .beam {
		position: absolute;
		inset: -0.5rem 0;
		padding: 0;
		border-left: 2px solid var(--accent);
		opacity: 0;
	}

	.chunks {
		display: grid;
		grid-template-columns: repeat(4, 2.75rem);
		gap: 0.5rem;
	}

	.chunks div {
		height: 1.6rem;
		background: repeating-linear-gradient(#999 0 2px, transparent 2px 6px) center / 70% 0.9rem no-repeat #444;
	}

	.chunks .hit {
		background-color: var(--accent);
	}

	.query {
		margin-top: 0.75rem;
		font-size: 0.88em;
	}

	.pages {
		position: relative;
		display: grid;
		grid-template-columns: repeat(25, 1fr);
		gap: 3px;
		/* room for the cursor, which would otherwise make the panel scroll sideways */
		contain: paint;
		margin: 0.1rem -1rem;
		padding: 1rem;
	}

	.pages i {
		aspect-ratio: 3 / 4;
		border-radius: 1px;
		background: #555;
	}

	.pages .read {
		background: var(--accent);
	}

	/* As large as the grid, so percentages move the cursor across the pages */
	.agent {
		position: absolute;
		inset: 1rem;
		translate: 26% 87.5%;
		pointer-events: none;
	}

	.agent svg {
		width: 1.25rem;
		fill: var(--accent);
		stroke: #fff;
		stroke-width: 1.5;
		stroke-linejoin: round;
		overflow: visible;
	}

	.table {
		display: grid;
		grid-template-columns: repeat(10, 1rem);
		gap: 0.35rem;
	}

	.table i {
		height: 1rem;
		border-radius: 3px;
		background: #555;
	}

	.table .last {
		outline: 1px dashed #777;
		background: none;
	}

	.last::before {
		content: '';
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--accent);
	}

	@media (prefers-reduced-motion: no-preference) {
		.scan {
			animation: drop 5s calc(var(--i) * 0.35s) infinite backwards;
		}

		.clean {
			animation: reveal 5s infinite;
		}

		.beam {
			animation: sweep 5s infinite;
		}

		.chunks div {
			animation: split 5s cubic-bezier(0.3, 0, 0.1, 1) infinite;
		}

		.chunks .hit {
			animation-name: split, hit;
		}

		.query {
			animation: ask 5s infinite;
		}

		.p23,
		.p24 {
			animation: read-1 6s infinite;
		}

		.p57 {
			animation: read-2 6s infinite;
		}

		.p81 {
			animation: read-3 6s infinite;
		}

		.agent {
			animation: browse 6s cubic-bezier(0.3, 0, 0.1, 1) infinite;
		}

		.last::before {
			animation: fill 5s infinite;
		}
	}

	@keyframes drop {
		0% {
			transform: translateY(-8rem);
		}
		10%,
		75% {
			transform: none;
			opacity: 1;
		}
		80%,
		100% {
			transform: none;
			opacity: 0;
		}
	}

	@keyframes reveal {
		0%,
		15% {
			clip-path: inset(0 100% 0 0);
			animation-timing-function: linear;
		}
		50%,
		94% {
			clip-path: inset(0);
			opacity: 1;
		}
		100% {
			clip-path: inset(0);
			opacity: 0;
		}
	}

	@keyframes sweep {
		0%,
		10% {
			opacity: 0;
		}
		15% {
			translate: 0;
			opacity: 1;
			animation-timing-function: linear;
		}
		50% {
			translate: 100%;
			opacity: 1;
		}
		55%,
		100% {
			translate: 100%;
			opacity: 0;
		}
	}

	@keyframes split {
		0%,
		12%,
		100% {
			translate: calc(var(--x) * 0.5rem) calc(var(--y) * 0.5rem);
		}
		30%,
		88% {
			translate: 0 0;
		}
	}

	@keyframes ask {
		0%,
		32% {
			opacity: 0;
		}
		40%,
		84% {
			opacity: 1;
		}
		90%,
		100% {
			opacity: 0;
		}
	}

	@keyframes hit {
		0%,
		46% {
			background-color: #444;
		}
		52%,
		84% {
			background-color: var(--accent);
		}
		90%,
		100% {
			background-color: #444;
		}
	}

	/* The cursor stops at a page, and the page lights up */
	@keyframes browse {
		0%,
		100% {
			translate: 50% 50%;
			opacity: 0;
		}
		5% {
			translate: 50% 50%;
			opacity: 1;
		}
		16%,
		26% {
			translate: 96% 12.5%;
		}
		38%,
		48% {
			translate: 30% 62.5%;
		}
		58%,
		90% {
			translate: 26% 87.5%;
			opacity: 1;
		}
		96% {
			translate: 26% 87.5%;
			opacity: 0;
		}
	}

	@keyframes read-1 {
		0%,
		15%,
		100% {
			background: #555;
		}
		18%,
		94% {
			background: var(--accent);
		}
	}

	@keyframes read-2 {
		0%,
		37%,
		100% {
			background: #555;
		}
		40%,
		94% {
			background: var(--accent);
		}
	}

	@keyframes read-3 {
		0%,
		57%,
		100% {
			background: #555;
		}
		60%,
		94% {
			background: var(--accent);
		}
	}

	@keyframes fill {
		0%,
		25% {
			scale: 0;
		}
		32% {
			scale: 1.3;
		}
		37%,
		92% {
			scale: 1;
			opacity: 1;
		}
		100% {
			scale: 1;
			opacity: 0;
		}
	}
</style>
