/**
 * Pipeline's four stages (v44): what each one does and the tools it uses. The picture beside them follows the same
 * order: messy bubbles pour in, line up in lanes, settle into layered tables, then stack up as a dashboard.
 */

export type PipelineStage = { title: string; desc: string; tools: readonly string[] };

export const pipelineStages: readonly PipelineStage[] = [
  {
    title: 'Ingest',
    desc: 'Raw events pour in from APIs, files and streams: messy, mixed, and arriving all at once.',
    tools: ['Python', 'Kafka', 'REST APIs'],
  },
  {
    title: 'Transform',
    desc: 'Each record gets cleaned, typed and sorted, so every bubble ends up in the right lane.',
    tools: ['dbt', 'Spark', 'SQL'],
  },
  {
    title: 'Store',
    desc: 'Clean data settles into warehouse tables, layered and ready to be asked questions.',
    tools: ['Snowflake', 'Postgres', 'S3'],
  },
  {
    title: 'Serve',
    desc: 'The same data now powers a live dashboard that people actually look at.',
    tools: ['Streamlit', 'Recharts', 'FastAPI'],
  },
];

/** The counter line over the stage name: "02 / 04 · How a pipeline works". */
export const pipelineEyebrow = 'How a pipeline works';
