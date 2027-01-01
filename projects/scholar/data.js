/* The made-up person, companies and posts on these pages. */

export const PERSON = 'Robin Sample';
/** What the résumé reader finds on Robin's résumé (reads.json), as words the scorer compares. */
export const SKILLS = ['aws', 'docker', 'fastapi', 'flask', 'git', 'github actions', 'javascript', 'mentoring', 'postgresql', 'python', 'sql'];

/** Five posts for the overview, scored with the project's own no-AI rule. */
export const POSTS = [
  { title: 'Data engineer', at: 'Quiet Lighthouse', text: 'Our pipelines use Python, SQL, Spark, Airflow and Kafka.' },
  { title: 'Backend engineer', at: 'Moon Bakery', text: 'You will build services in Python with SQL and PostgreSQL, ship them in Docker on AWS, and add a little Kafka.' },
  { title: 'Platform engineer', at: 'Tall Giraffe', text: 'Kubernetes, Docker, Linux, Terraform and Jenkins are our daily tools.' },
  { title: 'Frontend engineer', at: 'Sleepy Fox', text: 'We care about JavaScript, React, CSS and a tidy Git history.' },
  { title: 'ML engineer', at: 'Paper Boat', text: 'Train models in Python with PyTorch and pandas, then package them with Docker.' },
];

/** Three posts for the scoring page, already split the way the AI step splits them. */
export const ASKS = [
  { title: 'Backend engineer', at: 'Moon Bakery', must: ['Python', 'SQL', 'Docker', 'AWS', 'Kafka'], nice: ['FastAPI', 'Redis'], keys: ['microservices', 'GitHub Actions'], years: 3 },
  { title: 'Data engineer', at: 'Quiet Lighthouse', must: ['Python', 'SQL', 'Spark', 'Airflow'], nice: ['Kafka', 'AWS'], keys: ['pipelines', 'PostgreSQL'], years: 5 },
  { title: 'Frontend engineer', at: 'Sleepy Fox', must: ['JavaScript', 'React', 'CSS'], nice: ['Figma', 'Git'], keys: ['accessibility', 'GraphQL'], years: 2 },
];
