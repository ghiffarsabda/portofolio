<script lang="ts">
	import Pipeline from '#lib/Pipeline.svelte';

	/** Phones get the short version */
	let { brief = false }: { brief?: boolean } = $props();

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
</script>

<div class="chapter">
	<strong>An empty data panel</strong>
	{#if !brief}<span class="line">Day one</span>{/if}
	<div>
		{brief ? `Me and my partner were given this to fill in:` : `Pratama is actually a tax consulting firm, but they do have a research department around taxes and finance. On the first day, me and my partner were given this to fill in:`}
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
				<span class="boxes" aria-hidden="true">
					{#if brief}<i class={level} style:width="{(count / 18) * 100}%"></i>{:else}{#each { length: count }}<i class={level}></i>{/each}{/if}
				</span>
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
	{#if !brief}<span class="line">40 of the 56</span>{/if}
	<a class="tile" href="https://huggingface.co/datasets/Azzindani/IDX_Financial_Statements" target="_blank" rel="noopener">
		<strong>Someone already collected the XBRL files ↗</strong>{brief ? `yfinance filled the gaps. One simple Python script.` : `Some were missing or written poorly, so I filled those in from yfinance. One simple Python script and it works nicely.`}
	</a>
	<div class="tile">
		<strong>ESG scores are cheap</strong>{brief ? `One API call to Investverte. The missing ones, we got ourselves.` : `Just a simple API call to Investverte. A lot of companies still weren't in there though, so we had to get those ourselves.`}
	</div>
</div>

<div class="chapter">
	<strong>And then there comes the hard part</strong>
	{#if !brief}<span class="line">The other 16</span>{/if}
	<div>
		{brief ? `Remaining data does not already exist. We extract it from annual reports ourselves then faced a wall.` : `A lot of these don't exist anywhere openly. Even if they do, they're paid and over our budget. So we had to get them ourselves, out of annual and sustainability reports. Unfortunately, we faced a wall.`}
	</div>
	<div class="tile">
		<strong>What IDX has, vs. what we need</strong>
		{#if brief}
			<div class="years spans"><span>2015–2021<br /><small>Missing Reports</small></span><span class="has">2022–2024<br /><small>Available Reports</small></span></div>
		{:else}
			<div class="years">
				{#each years as year}<span class:has={year >= 2022}>{year}</span>{/each}
			</div>
		{/if}
		<ul>
			<li>{brief ? `No "download all" button.` : `No "download all PDFs" button.`}</li>
			<li>{brief ? `Wrong years, even wrong companies.` : `2022 reports named 2023, or even the wrong company's file.`}</li>
			<li>{brief ? `Some reports just aren't there.` : `Some companies did publish a report. It's just not there.`}</li>
		</ul>
	</div>
</div>

<div class="chapter">
	<strong>So we went to the companies' own websites</strong>
	{#if !brief}<span class="line">900+ websites in 3 days</span>{/if}
	<div class="tile">
		<strong>Now I need a server, a cheap one</strong>
		<div class="bill"><span>{brief ? `A laptop borrowed from IT` : `A laptop borrowed from IT, with Ubuntu and Tailscale`}</span><b>$0</b></div>
		<div class="bill"><span>{brief ? `DeepSeek + Agent Browser` : `DeepSeek driving Agent Browser, with a skill.md on how to find the reports`}</span><b>$10</b></div>
		<div class="bill"><span>Total</span><b>$10</b></div>
	</div>
	<div class="tile">
		<strong>{brief ? `Why not just a crawler?` : `Why use an AI? Why not just a simple crawler?`}</strong>{brief ? `900+ websites, all laid out differently. $10 gets the job done.` : `Because a lot of these websites are SPAs with no clear sitemap, and all of them are laid out differently. Mapping out 900+ websites is not worth the effort when $10 gets the job done.`}
	</div>
</div>

<div class="chapter">
	<strong>{brief ? `Pulling the data out is hard too` : `Now pulling the data out is also a hard part`}</strong>
	{#if !brief}<span class="line">Mostly poor scans</span>{/if}
	<div>{brief ? `OCR alone won't work, and whole PDFs are costly for an LLM. So, a RAG pipeline.` : `Every layout is different, so OCR and a Python script alone won't work. And feeding whole PDFs to an LLM is costly. So we built a proper RAG pipeline.`}</div>
	<Pipeline {brief} />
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
		margin-left: clamp(0.5rem, 2vw, 1.25rem);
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

	.spans {
		grid-template-columns: 1fr 1fr;
	}

	.boxes i[style] {
		aspect-ratio: auto;
		height: 0.55rem;
	}

	.years span {
		align-content: center;
		padding: 0.35rem 0;
		border: 1px dashed #555;
		border-radius: 0.5rem;
	}

	.spans {
		font-weight: 700;
	}

	.spans small {
		font-weight: 400;
		font-size: min(0.8rem, 4.6vw - 7.2px); /* as big as fits on one line */
		white-space: nowrap;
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
</style>
