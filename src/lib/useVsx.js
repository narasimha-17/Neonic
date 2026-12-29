/* The Open VSX extensions installed in Buson Dev. */
import { useEffect, useState } from 'react';
import { readExtension } from './vsix.js';
import { store } from './devTools.js';

const INSTALLED = 'buson-dev-installed';
const load = (key) => { try { const value = JSON.parse(localStorage.getItem(key)); return Array.isArray(value) ? value : []; } catch { return []; } };
const slim = ({ id, name, note, publisher, verified, downloads, version, icon, download, page }) => ({ id, name, note, publisher, verified, downloads, version, icon, download, page });

export default function useVsx(say) {
  const [installed, setInstalled] = useState(() => load(INSTALLED));
  const [busy, setBusy] = useState(null); /* the id being installed */
  const [refused, setRefused] = useState({}); /* id → why it can't work here */
  useEffect(() => { store(INSTALLED, installed); }, [installed]);

  const useTheme = (id, label) => setInstalled((all) => all.map((item) => ({ ...item, theme: item.id === id ? label : null })));

  /* Installs, or replaces an installed version with a newer one, keeping it on or off as it was. */
  const install = async (item) => {
    if (busy) return;
    setBusy(item.id);
    try {
      const found = await readExtension(item.download);
      if (!found.themes.length && !found.snippets.length && !found.icons) {
        setRefused((all) => ({ ...all, [item.id]: found.code ? 'It works by running program code, which needs VS Code. Buson Dev can use color themes, file icons and snippets.' : 'It has no color theme, file icons or web snippets for Buson Dev to use.' }));
        say(`${item.name} can’t work in Buson Dev.`);
      } else {
        const before = installed.find((other) => other.id === item.id);
        const theme = before ? (found.themes.find((entry) => entry.label === before.theme)?.label || null) : found.themes[0]?.label || null;
        setInstalled((all) => [...all.filter((other) => other.id !== item.id).map((other) => (theme ? { ...other, theme: null } : other)), { ...slim(item), themes: found.themes, snippets: found.snippets, icons: found.icons, commands: found.commands, partly: found.code, enabled: before ? before.enabled : true, theme }]);
        say(before ? `${item.name} updated to ${item.version}.` : found.icons && !theme ? `${item.name} installed. Its file icons are on.` : theme ? `${item.name} installed. Theme “${theme}” is on.` : `${item.name} installed. Type a snippet’s word and press Tab.`);
      }
    } catch (error) {
      say(error.message);
    }
    setBusy(null);
  };

  const active = installed.filter((item) => item.enabled);
  const themed = active.find((item) => item.theme);
  return {
    installed,
    busy,
    refused,
    install,
    useTheme,
    uninstall: (id) => setInstalled((all) => all.filter((item) => item.id !== id)),
    toggle: (id) => setInstalled((all) => all.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item))),
    theme: themed?.themes.find((entry) => entry.label === themed.theme) || null,
    snippets: active.flatMap((item) => item.snippets),
    icons: active.findLast((item) => item.icons)?.icons || null
  };
}
