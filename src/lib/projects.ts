export type Project = { name: string; about: string; url?: string; live?: boolean };

/** `live` is only set for ventures: still running with users, or not anymore. */
export const projects: { type: string; items: Project[] }[] = [
	{
		type: 'Client work',
		items: [
			{ name: 'KORMI Kota Bandung', about: "Website for the city's recreational sports community.", url: 'https://kormi-silk.vercel.app' },
			{ name: 'School co-op', about: 'Savings, loans, cash book and yearly profit sharing.' }
		]
	},
	{
		type: 'Company work',
		items: [
			{ name: 'Patali Coffee', about: 'ERP for purchasing and stock, synced with their point of sale.' },
			{ name: 'Pratama Indomitra', about: 'Scrapers and a RAG pipeline over thousands of corporate reports.' },
			{ name: 'Docilworks', about: '10+ internal apps and an inventory forecast with under 5% monthly error.' }
		]
	},
	{
		type: 'Ventures',
		items: [
			{ name: 'Readable', about: 'Open financial data on 900+ Indonesian listed companies.', url: 'https://readable.id', live: true },
			{ name: 'Vessle', about: 'Invite-only professional directory with 100+ active users.', url: 'https://staylinked.vercel.app', live: true },
			{ name: 'Aksesso', about: 'ERP with usage-based billing.', url: 'https://aksesso-reborn.vercel.app', live: true },
			{ name: 'EasyNest', about: 'Nesting engine that cuts material waste for manufacturers.', live: false },
			{ name: 'AutoJournal', about: 'Accounting by chat. Won a business funding competition.', live: false }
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
