/* scholar-bot's no-AI matching, in the browser: _kw_in_text, extract_job and score_match
   from its src/fallback_extractor.py, calculate_match_score from src/skills_extractor.py, and the seven-part résumé check from app.py.
   tools/check_match_rules.py runs both and fails if they ever disagree. */

const TECH = ['python', 'java', 'javascript', 'typescript', 'go', 'golang', 'rust', 'c++', 'c#', 'ruby', 'php', 'swift', 'kotlin', 'scala', 'r', 'matlab', 'bash', 'shell', 'sql', 'html', 'css',
  'react', 'angular', 'vue', 'django', 'flask', 'fastapi', 'spring', 'spring boot', 'nodejs', 'express', 'tensorflow', 'pytorch', 'keras', 'sklearn', 'scikit-learn', 'pandas', 'numpy',
  'nextjs', 'nuxtjs', 'laravel', 'rails', 'graphql', 'grpc', 'rest', 'restful', 'hibernate', 'aws', 'gcp', 'azure', 'docker', 'kubernetes', 'k8s', 'terraform', 'ansible', 'jenkins',
  'github actions', 'circleci', 'gitlab', 'ci/cd', 'devops', 'mlops', 'linux', 'unix', 'spark', 'kafka', 'airflow', 'dbt', 'snowflake', 'redshift', 'bigquery', 'postgresql', 'postgres',
  'mysql', 'mongodb', 'redis', 'elasticsearch', 'dynamodb', 'cassandra', 'sqlite', 'rabbitmq', 'agentic ai', 'genai', 'llm', 'llms', 'rag', 'vector database', 'vector databases',
  'git', 'jira', 'confluence', 'slack', 'figma', 'postman', 'grafana', 'prometheus', 'mcp', 'quartz scheduler', 'agile', 'scrum', 'leadership', 'communication', 'mentoring', 'problem solving'];

const has = (kw, text) => (kw.includes(' ') ? text.includes(kw) : new RegExp(`(?<![a-z0-9])${kw.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(?![a-z0-9])`).test(text));

export const wanted = (description) => { const low = description.toLowerCase(); return TECH.filter((w) => has(w, low)).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)); };

export function score(skills, description) {
  const mine = new Set(skills.map((s) => s.toLowerCase())); const need = wanted(description);
  const matched = need.filter((s) => mine.has(s));
  return { need, matched, missing: need.filter((s) => !mine.has(s)), score: need.length ? Math.round((matched.length / need.length) * 1000) / 10 : 0 };
}

/** The AI-mode score: skills_extractor.py's calculate_match_score, from counts.
    Must-haves are worth 70, nice-to-haves 20, key phrases 10, years 10, and it stops at 100. */
export function recipe({ must, mustHit, nice, niceHit, keys, keysHit, years, asked }) {
  const part = { must: (mustHit / Math.max(must, 1)) * 70, nice: (niceHit / Math.max(nice, 1)) * 20, keys: (keysHit / Math.max(keys, 1)) * 10, years: asked > 0 ? Math.min(years / asked, 1) * 10 : 10 };
  return { ...part, total: Math.min(part.must + part.nice + part.keys + part.years, 100) };
}

/** The résumé check: seven parts, a hundred points. */
export const CHECK = [['contact_info', 'Contact details', 20], ['summary', 'Short summary', 15], ['skills_section', 'Skills', 15], ['experience', 'Experience', 20], ['education', 'Education', 10], ['keywords', '10+ skill words', 10], ['length', '400 to 1,200 words', 10]];

/* The jobs and companies on the page are made up. */
export const JOBS = [
  { title: 'Backend engineer', at: 'Paper Kite Labs', text: 'You will build services in Python with SQL, ship them in Docker on AWS, and look after our Git history.' },
  { title: 'Data engineer', at: 'Blue Teapot', text: 'Our pipelines use Python, SQL, Spark, Airflow and Kafka.' },
  { title: 'Frontend engineer', at: 'Moon Bakery', text: 'We care about JavaScript, React, CSS and a tidy Figma file.' },
  { title: 'ML engineer', at: 'Sleepy Fox', text: 'Train models in Python with PyTorch and pandas, then package them with Docker.' },
  { title: 'Platform engineer', at: 'Tall Giraffe', text: 'Kubernetes, Docker, Linux, Terraform and Jenkins are our daily tools.' },
];
