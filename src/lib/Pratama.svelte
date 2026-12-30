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
		{@html brief ? `Me and my partner were <b>given this to fill in</b>:` : `Pratama is actually a <b>tax consulting firm</b>, but they do have a <b>research department</b> around taxes and finance. On the first day, me and my partner were <b>given this to fill in</b>:`}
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
		<strong>Someone already collected the XBRL files ↗</strong>{@html brief ? `<b>yfinance filled the gaps.</b> One simple Python script.` : `<b>Some were missing</b> or written poorly, <b>so I filled those in from yfinance</b>. One simple Python script and it works nicely.`}
	</a>
	<div class="tile">
		<strong>ESG scores are cheap</strong>{@html brief ? `<b>One API call</b> to Investverte. <b>The missing ones, we got ourselves.</b>` : `Just <b>a simple API call</b> to Investverte. <b>A lot of companies still weren't in there</b> though, <b>so we had to get those ourselves</b>.`}
	</div>
</div>

<div class="chapter">
	<strong>And then there comes the hard part</strong>
	{#if !brief}<span class="line">The other 16</span>{/if}
	<div>
		{@html brief ? `<b>Remaining data does not</b> already <b>exist</b>. We <b>extract it from annual reports</b> ourselves <b>then faced a wall</b>.` : `<b>A lot of these don't exist</b> anywhere openly. Even if they do, they're paid and over our budget. <b>So we had to get them</b> ourselves, <b>out of annual and sustainability reports</b>. Unfortunately, <b>we faced a wall</b>.`}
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
			<li>{@html brief ? `<b>No "download all"</b> button.` : `<b>No "download all PDFs"</b> button.`}</li>
			<li>{@html brief ? `<b>Wrong years</b>, even <b>wrong companies</b>.` : `<b>2022 reports named 2023</b>, or even <b>the wrong company's file</b>.`}</li>
			<li>{@html brief ? `Some <b>reports</b> just <b>aren't there</b>.` : `<b>Some companies did publish</b> a report. <b>It's just not there.</b>`}</li>
		</ul>
	</div>
</div>

<div class="chapter">
	<strong>So we went to the companies' own websites</strong>
	{#if !brief}<span class="line">900+ websites in 3 days</span>{/if}
	<div class="tile">
		<strong>Now I need a cheap server</strong>
		<div class="bill"><span>{@html brief ? `<b>A laptop borrowed from IT</b>` : `<b>A laptop borrowed from IT</b>, with Ubuntu and Tailscale`}</span><b>$0</b></div>
		<div class="bill"><span>{@html brief ? `<b>DeepSeek + Agent Browser</b>` : `<b>DeepSeek driving Agent Browser</b>, with a skill.md on how to find the reports`}</span><b>$10</b></div>
		<div class="bill"><span><b>Total</b></span><b>$10</b></div>
	</div>
	<div class="tile">
		<strong>{brief ? `Why not just a crawler?` : `Why use an AI? Why not just a simple crawler?`}</strong>{@html brief ? `900+ websites, <b>all laid out differently</b>. <b>$10 gets the job done.</b>` : `Because a lot of these websites are SPAs with no clear sitemap, and <b>all of them are laid out differently</b>. Mapping out 900+ websites is <b>not worth the effort when $10 gets the job done</b>.`}
	</div>
</div>

<div class="chapter">
	<strong>{brief ? `Pulling the data out is hard too` : `Now pulling the data out is also a hard part`}</strong>
	{#if !brief}<span class="line">Mostly poor scans</span>{/if}
	<div>{@html brief ? `<b>OCR alone won't work</b>, and <b>whole PDFs are costly</b> for an LLM. <b>So, a RAG pipeline.</b>` : `Every layout is different, so <b>OCR and a Python script alone won't work</b>. And <b>feeding whole PDFs to an LLM is costly</b>. <b>So we built a</b> proper <b>RAG pipeline</b>.`}</div>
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
