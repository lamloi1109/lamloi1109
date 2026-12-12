import { getCollection } from 'astro:content';
import { groups } from '../data/groups';

export async function getProjects() {
  return (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order);
}

/** Skill → number of projects/groups using it, built from tags + stack. */
export async function getSkills() {
  const projects = await getProjects();
  const count = new Map<string, number>();
  const add = (names: string[]) => new Set(names).forEach((n) => count.set(n, (count.get(n) ?? 0) + 1));
  projects.forEach((p) => add([...p.data.tags, ...p.data.stack.map(normalize)]));
  groups.forEach((g) => add(g.tags));
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

// Collapse versioned stack entries ("Oracle 10g", "Next.js 14") into one skill name.
function normalize(s: string) {
  return s.replace(/\s+(\d[\d.]*[gx]?|\(.*\))$/i, '').replace(/^\.NET.*/, '.NET');
}
