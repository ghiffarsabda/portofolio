<script lang="ts">
	// The 56 variables of the data panel, by where they came from
	const variables: [source: string, count: number, level: string][] = [
		['Financials', 18, 'easy'],
		['Market data', 10, 'easy'],
		['ESG scores', 12, 'easy'],
		['Has a report?', 3, 'medium'],
		['Taxes', 3, 'hard'],
		['Board members', 10, 'hard']
	];

	const years = Array.from({ length: 10 }, (_, i) => 2015 + i);

	// Which of the 100 pages light up; only an illustration
	const read = [23, 24, 57, 81];
</script>

<div class="chapter">
	<strong>An empty data panel</strong>
	<span class="line">Day one</span>
	<div>
		Pratama is actually a tax consulting firm, but they do have a research department around taxes and finance. On the first day, me and my partner were given
		this to fill in:
	</div>
	<div class="tile">
		<div class="sum">
			<span><strong>925</strong>companies</span>×<span><strong>10</strong>years</span>×<span><strong>56</strong>variables</span>
		</div>
		<strong class="total">518,000</strong>boxes to fill
	</div>
	<div class="tile">
		<strong>The 56 variables</strong>
		{#each variables as [source, count, level]}
			<div class="variable">
				<span>{source}</span>
				<span class="boxes" aria-hidden="true">{#each { length: count }}<i class={level}></i>{/each}</span>
				<span>{count}</span>
			</div>
		{/each}
		<div class="legend">
			{#each ['easy', 'medium', 'hard'] as level}<span><i class={level}></i> {level}</span>{/each}
		</div>
	</div>
</div>

<div class="chapter">
	<strong>The easy part</strong>
	<span class="line">40 of the 56</span>
	<a class="tile" href="https://huggingface.co/datasets/Azzindani/IDX_Financial_Statements" target="_blank" rel="noopener">
		<strong>Someone already collected the XBRL files ↗</strong>Some were missing or written poorly, so I filled those in from yfinance. One simple Python
		script and it works nicely.
	</a>
	<div class="tile">
		<strong>ESG scores are cheap</strong>Just a simple API call to Investverte. A lot of companies still weren't in there though, so we had to get those ourselves.
	</div>
</div>

<div class="chapter">
	<strong>And then there comes the hard part</strong>
	<span class="line">The other 16</span>
	<div>
		A lot of these don't exist anywhere openly. Even if they do, they're paid and over our budget. So we had to get them ourselves, out of annual and
		sustainability reports. Unfortunately, we faced a wall.
	</div>
	<div class="tile">
		<strong>What IDX has, vs. what we need</strong>
		<div class="years">
			{#each years as year}<span class:has={year >= 2022}>{year}</span>{/each}
		</div>
		<ul>
			<li>No "download all PDFs" button.</li>
			<li>2022 reports named 2023, or even the wrong company's file.</li>
			<li>Some companies did publish a report. It's just not there.</li>
		</ul>
	</div>
</div>

<div class="chapter">
	<strong>So we went to the companies' own websites</strong>
	<span class="line">900+ websites in 3 days</span>
	<div class="tile">
		<strong>Now I need a server, a cheap one</strong>
		<div class="bill"><span>A laptop borrowed from IT, with Ubuntu and Tailscale</span><b>$0</b></div>
		<div class="bill"><span>DeepSeek driving Agent Browser, with a skill.md on how to find the reports</span><b>$10</b></div>
		<div class="bill"><span>Total</span><b>$10</b></div>
	</div>
	<div class="tile">
		<strong>Why use an AI? Why not just a simple crawler?</strong>Because a lot of these websites are SPAs with no clear sitemap, and all of them are laid out
		differently. Mapping out 900+ websites is not worth the effort when $10 gets the job done.
	</div>
</div>

<div class="chapter">
	<strong>Now pulling the data out is also a hard part</strong>
	<span class="line">Mostly poor scans</span>
	<div>Every layout is different, so OCR and a Python script alone won't work. And feeding whole PDFs to an LLM is costly. So we built a proper RAG pipeline.</div>
	<ol>
		<li class="tile"><strong>Scanned PDF</strong>Basically a stack of blurry pictures.</li>
		<li class="tile"><strong>Docling + OCR</strong>Turns it into a clean .md file, on a rented GPU. Paid with Google Cloud's free $300 credit.</li>
		<li class="tile"><strong>Tantivy</strong>Splits it in chunks and makes them searchable.</li>
		<li class="tile">
			<strong>AI agents</strong>Plan the search, then only read the chunks they need.
			<div class="pages" aria-hidden="true">{#each { length: 100 }, i}<i class={read.includes(i) ? 'hard' : 'easy'}></i>{/each}</div>
			A 100-page report, and what the AI actually reads. Saved us billions of tokens.
		</li>
		<li class="tile"><strong>One more box filled</strong>And if the scan was too poor, Gemini looked at the page itself.</li>
	</ol>
	<div>Yea, that's basically it.</div>
</div>

<style>
	strong,
	b {
		color: #fff;
	}

	i {
		display: inline-block;
		width: 0.55rem;
		aspect-ratio: 1;
		border-radius: 2px;
	}

	.easy {
		background: #555;
	}

	.medium {
		background: color-mix(in srgb, var(--accent) 50%, #2a2a2a);
	}

	.hard {
		background: var(--accent);
	}

	.sum {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 0.88em;
	}

	.sum strong {
		font-size: 1.8em;
	}

	.total {
		margin-top: 1.1rem;
		padding-top: 1.1rem;
		border-top: 1px solid #444;
		font-size: 2.6em;
		line-height: 1.2;
	}

	.variable {
		display: grid;
		grid-template-columns: 8em 1fr auto;
		gap: 0.75rem;
		align-items: center;
		margin-top: 0.75rem;
		font-size: 0.95em;
	}

	.boxes {
		display: flex;
		flex-wrap: wrap;
		gap: 3px;
	}

	.legend {
		display: flex;
		gap: 1.25rem;
		margin-top: 1.4rem;
		font-size: 0.88em;
	}

	.years {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 0.5rem;
		margin: 1rem 0 1.2rem;
		text-align: center;
	}

	.years span {
		padding: 0.35rem 0;
		border: 1px dashed #555;
		border-radius: 0.5rem;
	}

	.years .has {
		border: 1px solid var(--accent);
		background: var(--accent);
		color: #fff;
	}

	ul {
		margin: 0;
		padding-left: 1.2em;
	}

	li + li {
		margin-top: 0.6rem;
	}

	.bill {
		display: flex;
		justify-content: space-between;
		gap: 1.5rem;
		margin-top: 0.9rem;
	}

	.bill:last-child {
		padding-top: 0.9rem;
		border-top: 1px dashed #555;
	}

	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	ol li + li {
		position: relative;
		margin-top: 2.1rem;
	}

	ol li + li::before {
		content: '↓';
		position: absolute;
		inset: -1.88rem 0 auto;
		text-align: center;
		color: var(--accent);
	}

	.pages {
		display: grid;
		grid-template-columns: repeat(25, 1fr);
		gap: 3px;
		margin: 1.1rem 0;
	}

	.pages i {
		width: auto;
		aspect-ratio: 3 / 4;
		border-radius: 1px;
	}
</style>
