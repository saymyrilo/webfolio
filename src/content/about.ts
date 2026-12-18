/**
 * About's build-up copy (v44). The question is typed, split into these tokens, and answered with these cards.
 * PLACEHOLDER: the card lines are stand-in copy for Cirilo to replace.
 */

/** What is typed, then the autocomplete ghost that Tab accepts. */
export const aboutQuestion = { typed: 'What can Cirilo', ghost: ' build with my data?' } as const;

/** Each token with its (made-up) vocabulary id. "Cirilo" splits in two, as a tokenizer would. */
export const aboutTokens: readonly { text: string; id: number }[] = [
  { text: 'What', id: 2861 },
  { text: 'can', id: 4177 },
  { text: 'Cir', id: 751 },
  { text: 'ilo', id: 1867 },
  { text: 'build', id: 3092 },
  { text: 'with', id: 8104 },
  { text: 'my', id: 8105 },
  { text: 'data', id: 1454 },
  { text: '?', id: 63 },
];

export type AboutCard = {
  title: string;
  desc: string;
  /** Three next-token candidates with their odds in %; the first one wins. */
  candidates: readonly { text: string; pct: number }[];
};

export const aboutCards: readonly AboutCard[] = [
  {
    title: 'Data pipelines',
    desc: 'Raw events become clean, trusted tables.',
    candidates: [{ text: 'Data', pct: 84 }, { text: 'Stream', pct: 9 }, { text: 'ETL', pct: 4 }],
  },
  {
    title: 'Cloud warehouses',
    desc: 'Everything in one place, ready for questions.',
    candidates: [{ text: 'Cloud', pct: 81 }, { text: 'Ware', pct: 11 }, { text: 'Lake', pct: 5 }],
  },
  {
    title: 'Security monitoring',
    desc: 'Threats spotted before they spread.',
    candidates: [{ text: 'Sec', pct: 78 }, { text: 'Threat', pct: 12 }, { text: 'Guard', pct: 6 }],
  },
  {
    title: 'Dashboards',
    desc: 'Numbers people actually read.',
    candidates: [{ text: 'Dash', pct: 88 }, { text: 'Report', pct: 7 }, { text: 'Chart', pct: 3 }],
  },
  {
    title: 'Automation',
    desc: 'Repetitive work runs itself.',
    candidates: [{ text: 'Auto', pct: 84 }, { text: 'Process', pct: 9 }, { text: 'Flow', pct: 4 }],
  },
];
