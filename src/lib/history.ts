import type { Component } from 'svelte';
import { archive } from '#lib/archive.ts';
import Pratama from '#lib/Pratama.svelte';

const writeUp = (name: string) => archive.find((project) => project.name === name)?.url;

export type History = {
	title: string;
	subtitle: string;
	/** The subtitle on phones */
	short: string;
	/** What it took, shown as tags */
	skills?: string[];
	stack?: string[];
	/** For a story told with its own visuals */
	body?: Component<{ brief?: boolean }>;
	stats?: [value: string, label: string][];
	timeline?: { title: string; period: string; cards: { name: string; text: string; url?: string }[] }[];
};

/** What the split view shows for each company, by its name in projects.ts. */
export const history: Record<string, History> = {
	'Pratama Indomitra': {
		title: 'What I did in Pratama as a Researcher',
		subtitle: "And how I collected <b>900+ IDX listed companies'</b> quantitative and qualitative financial data over the past <b>10 years</b> in <b>less than 30 days</b>.",
		short: '<b>900+ IDX companies</b>, <b>10 years</b> of data, in <b>less than 30 days</b>.',
		skills: ['Data collection', 'Web scraping', 'RAG', 'AI agents', 'OCR'],
		stack: ['Python', 'Docling', 'Tantivy', 'Google Cloud'],
		body: Pratama
	},
	'Patali Coffee': {
		title: 'What I did in Patali Coffee as a Software Engineer',
		subtitle: 'And how I built a custom stock management system around their already-existing POS system (ESB POS).',
		short: 'A custom stock system around the POS they already had.'
	},
	Docilworks: {
		title: 'What I did in Docilworks as a Whole',
		subtitle: 'See how I progressed on Docilworks from a small e-commerce dropshipping company to one of the biggest motorpart production brands in Indonesia within 3 years.',
		short: 'From small dropshipping company to one of the biggest motorpart brands in Indonesia, in 3 years.',
		stats: [
			['3 years', 'from operations to Head of IT'],
			['2x', 'monthly revenue in 8 months'],
			['25+', 'people led'],
			['<5%', 'stock forecast error, every month']
		],
		timeline: [
			{
				title: 'Head of IT',
				period: 'Aug 2024–Jul 2025',
				cards: [
					{ name: 'Manufacturing app', text: 'Raw materials to finished goods, with stock levels and audits.', url: writeUp('Manufacturing Process App') },
					{ name: 'Warehouse apps', text: 'Stock in, stock out and audits for staff, reports for managers.', url: writeUp('Warehouse App for Managers') },
					{ name: 'HR app', text: 'Employee data, attendance and overtime.', url: writeUp('HR & Attendance App') },
					{ name: 'Inventory forecast', text: 'No more overstocking or running out.' }
				]
			},
			{
				title: 'General Manager',
				period: 'Aug 2023–Aug 2024',
				cards: [
					{ name: 'Growth', text: 'Doubled monthly revenue with a team of 15+.' },
					{ name: 'SOPs', text: 'Rebuilt how every department works, in writing.' }
				]
			},
			{
				title: 'General Operations',
				period: 'Jul 2022–Aug 2023',
				cards: [{ name: 'Every kind of work', text: 'Rotated across departments, did the work by hand, and fixed what was slow.' }]
			}
		]
	}
};
