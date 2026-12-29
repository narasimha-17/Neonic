import { useEffect, useState } from 'react';
import { demoUser } from '../data/workspace.js';

export const SETTINGS_KEY = 'neonic-settings';

const DEFAULTS = {
  fullName: `${demoUser.first} ${demoUser.last}`,
  callName: '',
  greet: true,
  work: '',
  photo: '', /* a small picture as a data: address, made in this browser */
  accountId: '',
  enterSends: true,
  model: 'quark',
  thinking: 'off',
  largeText: false,
  wrapCode: false,
  breakMinutes: 0
};

/* randomUUID needs a secure page; the fallback only has to look like an ID. */
const newId = () => crypto.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));

function read() {
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(SETTINGS_KEY)); } catch { /* storage can be blocked or hold something unreadable */ }
  const settings = { ...DEFAULTS, ...stored };
  if (!settings.accountId) settings.accountId = newId();
  return settings;
}

/* The name shown, the name greeted by and the initials, however much of the form is filled in. */
export function names({ fullName, callName }) {
  const full = fullName.trim() || DEFAULTS.fullName;
  const words = full.split(/\s+/);
  const call = callName.trim() || words[0];
  const initials = [words[0], words.length > 1 ? words.at(-1) : ''].map((word) => Array.from(word)[0] || '').join('').toUpperCase();
  return { full, call, initials };
}

/* Your profile and preferences. Kept in this browser only and never sent anywhere. */
export default function useSettings() {
  const [settings, setSettings] = useState(read);

  useEffect(() => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* full or blocked: keep them in memory */ }
  }, [settings]);

  const update = (changes) => setSettings((current) => ({ ...current, ...changes }));

  return [settings, update];
}
