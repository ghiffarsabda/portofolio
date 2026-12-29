export type Job = { title: string; period: string; done: string[] };
/** `jobs`, newest first, are for company work: `about` is then my (latest) title there. */
export type Project = { name: string; about: string; url?: string; live?: boolean; period?: string; place?: string; jobs?: Job[] };

/** `live` is only set for ventures: still running with users, or not anymore. */
export const projects: { type: string; items: Project[] }[] = [
	{
		type: 'Company work',
		items: [
			{
				name: 'Pratama Indomitra',
				period: 'Jul–Sep 2026',
				about: 'Researcher',
				place: 'Jakarta · Tax consulting',
				jobs: [
					{
						title: 'Researcher',
						period: 'Jul–Sep 2026',
						done: ['Studied tax compliance, ESG and women on boards across 900+ listed companies', 'Built the scrapers and RAG pipeline that read thousands of their reports']
					}
				]
			},
			{
				name: 'Patali Coffee',
				period: 'Apr–Jun 2026',
				about: 'Software Engineer',
				place: 'Bandung · Food & beverage',
				jobs: [
					{
						title: 'Software Engineer',
						period: 'Apr–Jun 2026',
						done: ['Built their ERP, synced in real time with their point of sale', 'Reworked purchasing and stock with clear segregation of duties']
					}
				]
			},
			{
				name: 'Docilworks',
				period: 'Jul 2022–Jul 2025',
				about: 'Head of IT',
				place: 'Bandung · Manufacturing & e-commerce',
				jobs: [
					{ title: 'Head of IT', period: 'Aug 2024–Jul 2025', done: ['Led 25+ people', 'Shipped 10+ internal apps, from inventory to HR', 'Kept stock forecasts under 5% error every month'] },
					{ title: 'General Manager', period: 'Aug 2023–Aug 2024', done: ['Led 15+ people across 8 departments', 'Doubled monthly revenue in 8 months'] },
					{ title: 'General Operations', period: 'Jul 2022–Aug 2023', done: ['Rotated across departments to find and fix what slowed them down'] }
				]
			}
		]
	},
	{
		type: 'Ventures',
		items: [
			{ name: 'Readable', about: 'Open financial data on 900+ Indonesian listed companies.', url: 'https://readable.id', live: true },
			{ name: 'Vessle', about: 'Invite-only professional directory with 100+ active users.', url: 'https://www.vessle.org', live: true },
			{ name: 'Aksesso', about: 'ERP with usage-based billing.', url: 'https://aksesso-reborn.vercel.app', live: true },
			{ name: 'EasyNest', about: 'Nesting engine that cuts material waste for manufacturers.', live: false },
			{ name: 'AutoJournal', about: 'Accounting by chat. Won a business funding competition.', live: false }
		]
	},
	{
		type: 'Client work',
		items: [
			{ name: 'KORMI Kota Bandung', about: "Website for the city's recreational sports community.", url: 'https://kormi-silk.vercel.app' },
			{ name: 'School co-op', about: 'Savings, loans, cash book and yearly profit sharing.' }
		]
	},
	{
		type: 'Experiments',
		items: [
			{ name: 'whatsapp-cli', about: 'WhatsApp in the terminal, for humans and AI agents.', url: 'https://github.com/ghiffarsabda/whatsapp-cli' },
			{ name: 'music-cli', about: 'Ad-free music in the terminal, with synced lyrics.', url: 'https://github.com/ghiffarsabda/music-cli' },
			{ name: 'screenshotr', about: 'Turns any webpage into an SVG screenshot.', url: 'https://github.com/ghiffarsabda/screenshotr' },
			{ name: 'bandtrack', about: 'Locks YouTube quality and tracks the bandwidth it uses.', url: 'https://github.com/ghiffarsabda/bandtrack' }
		]
	}
];
