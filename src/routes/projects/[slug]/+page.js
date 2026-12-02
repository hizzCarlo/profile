import { error } from '@sveltejs/kit';
import { profile } from '$lib/profile.js';

const projects = profile.projects;

export const prerender = true;

export function entries() {
  return projects.map((p) => ({ slug: p.slug }));
}

export function load({ params }) {
  const i = projects.findIndex((p) => p.slug === params.slug);
  if (i < 0) error(404, 'Project not found');
  return { project: projects[i], next: projects[(i + 1) % projects.length] };
}
