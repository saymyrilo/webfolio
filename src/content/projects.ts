export type Project = { name: string; tags: string; image: string; slug: string };

/** The mockup's rule: lower-case, runs of non [a-z0-9] become '-', trim leading/trailing '-'. */
export function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** URL of a photo in public/media under the site's base path; `480` picks the small variant. */
export function mediaUrl(image: string, size?: 480): string {
  return `${import.meta.env.BASE_URL}media/${image}${size ? `_${size}` : ''}.webp`;
}

const RAW: ReadonlyArray<readonly [name: string, tags: string, image: string]> = [
  ['Weather ETL', 'Airflow · Postgres', 'grass_shore_blue_waves'],
  ['Spotify Listening Lake', 'Python · S3 · dbt', 'sunflowers_underwater_glass_tower'],
  ['NYC Taxi Warehouse', 'Snowflake · SQL', 'tomorrowland_futuristic_city'],
  ['Stream Monitor', 'Kafka · Grafana', 'chrome_spheres_ocean_reflection'],
  ['Crypto Price Pipeline', 'Spark · Delta', 'underwater_eco_dome_city'],
  ['Retail Forecast', 'scikit-learn', 'ladybug_lily_pad_ripples'],
  ['Wind Power Analytics', 'Pandas · Streamlit', 'ocean_city_wind_turbine'],
  ['Log Search', 'Elasticsearch', 'glowing_green_glass_shelves'],
  ['Sensor Lakehouse', 'Databricks', 'underwater_grass_daisies_bubbles'],
  ['Game Stats API', 'FastAPI · Redis', 'windows_vista_desktop'],
  ['Fish Species CV', 'PyTorch', 'fresh_betta_fish_poster'],
  ['Data Quality Checks', 'Great Expectations', 'green_hills_waterfall_bubbles'],
];

export const projects: Project[] = RAW.map(([name, tags, image]) => ({ name, tags, image, slug: slug(name) }));

export function projectBySlug(s: string): Project | undefined {
  return projects.find((p) => p.slug === s);
}

/**
 * The aquarium behind the grid: a looping clip in public/media (e.g. 'aquarium.mp4'), like a live feed. Until there is
 * one (a free stock clip for now, your own video later), the tank is drawn in code.
 */
export const projectsTankVideo: string | null = null;

/** The bubble at the bottom of the grid; it pops when clicked and comes back on the next visit. */
export const projectsHint = 'Scroll or drag sideways. Click a project to open it!';

/**
 * PLACEHOLDER: every word of the project view, the same for each project until they have their own. Laid out like the
 * "aerolog" reference (main-layout-fruitger-aero-marked.jpg): a banner, a centre column, side columns of small widgets.
 */
export const projectViewCopy = {
  intro: 'Placeholder: one line on what this project is and why it exists.',
  facts: [
    ['Role', 'Placeholder'],
    ['Year', 'Placeholder'],
    ['Status', 'Placeholder'],
  ] as const,
  sections: [
    { id: 'overview', title: 'Overview', body: 'Placeholder: what the project is, the problem it solves, and who it is for.', chart: false },
    { id: 'how', title: 'How it works', body: 'Placeholder: the pipeline, the tools, and the interesting decisions.', chart: true },
    { id: 'results', title: 'Results', body: "Placeholder: numbers, what you learned, what you'd do next.", chart: false },
  ] as const,
  glance: [
    ['Rows a day', '—'],
    ['Run time', '—'],
    ['Tests', '—'],
  ] as const,
  notes: 'Placeholder: a short note, like a sticky on the side of the page.',
};
