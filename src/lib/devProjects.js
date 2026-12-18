import { FILE_ORDER, START_FILES } from '../data/devProject.js';
import { templateOf } from '../data/devTemplates.js';

/*
 * The projects in Buson Dev. Like the rest of the preview they are kept in this browser only (localStorage), so
 * clearing site data removes them. There are no ready-made projects: only the ones you create.
 */

const KEY = 'neonic-dev-projects';
const LEGACY = 'neonic-dev-files'; /* the single project saved before there was a project list */
export const MAX_PROJECTS = 30;

const hasFiles = (files) => Boolean(files) && FILE_ORDER.every((name) => typeof files[name] === 'string');
const valid = (item) => item && typeof item.id === 'string' && typeof item.name === 'string' && hasFiles(item.files);

export function loadProjects() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) return saved.filter(valid).map((item) => ({ template: 'blank', at: 0, ...item }));
  } catch { /* nothing saved, or storage blocked */ }
  /* The old single project becomes the first one, but only if it was edited: an untouched sample was never yours. */
  try {
    const old = JSON.parse(localStorage.getItem(LEGACY));
    if (old?.version === 2 && hasFiles(old.files) && FILE_ORDER.some((name) => old.files[name] !== START_FILES[name])) {
      return [{ id: 'first', name: 'Endpoint Explorer', template: 'explorer', files: old.files, at: Date.now() }];
    }
  } catch { /* nothing saved, or storage blocked */ }
  return [];
}

export function saveProjects(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage can be full or blocked */ }
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function makeProject(name, templateId) {
  const template = templateOf(templateId);
  return { id: newId(), name: name.trim() || template.name, template: template.id, files: { ...template.files }, at: Date.now() };
}

export const copyOf = (project) => ({ ...project, id: newId(), name: `${project.name} copy`.slice(0, 60), files: { ...project.files }, at: Date.now() });

/* A name that is safe to use for a file. */
export const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'project';

export function timeAgo(at) {
  const secs = Math.max(0, Math.round((Date.now() - at) / 1000));
  if (secs < 45) return 'just now';
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(at).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}
