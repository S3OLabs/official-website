/* The worked example shown wherever the website talks about automation: one everyday job, step by
   step, with the tool each step talks to. Edit the steps here to show a different workflow.
   The counts are illustrative and the website says so beside the diagram. */

export type AutomationStep = { title: string; tool: string; detail: string; count: number };

export const AUTOMATION_EXAMPLE = {
  heading: 'Automate your everyday process with us.',
  text: 'Show us the steps your team repeats every day. We connect the tools you already use and build the flow around your requirements, in iGaming, digital marketing or any other business.',
  name: 'Expired-domain vetting',
  schedule: 'Runs every night, without anyone starting it',
  unit: 'domains',
  steps: [
    { title: 'Collect', tool: 'ExpiredDomains.net', detail: 'The daily list of dropping domains', count: 1240 },
    { title: 'SEO checks', tool: 'SEO checker', detail: 'Spam and quality signals', count: 312 },
    { title: 'Domain availability', tool: 'WhoisFreaks', detail: 'WHOIS and registration status', count: 96 },
    { title: 'History', tool: 'Wayback Machine', detail: 'What the site used to be', count: 41 },
    { title: 'Traffic and links', tool: 'Ahrefs', detail: 'Organic traffic and referring domains', count: 12 },
  ] as AutomationStep[],
  result: { title: 'Shortlist', detail: 'Ready for your team to review each morning' },
  before: 'Five tools, one spreadsheet and most of a working day.',
  after: 'Runs overnight. Your team only reviews the shortlist.',
  note: 'An example workflow with illustrative numbers. Product names belong to their owners and are shown as examples of tools we connect.',
} as const;
