/*
 * Neonic reads with Indian voices: those for India (en-IN, hi-IN and so on). A browser that has none still
 * gets its other voices, so that something can be heard.
 */
export const isIndian = ({ lang }) => /[-_]IN\b/i.test(lang) || /^(as|bn|gu|hi|kn|ml|mr|or|pa|ta|te)\b/i.test(lang);
export const indianOnly = (voices) => {
  const found = voices.filter(isIndian);
  return found.length ? found : voices;
};
