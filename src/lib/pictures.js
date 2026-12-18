/*
 * Pictures from the model arrive as data and are far too big for localStorage, which holds a few megabytes in all.
 * They are kept in IndexedDB instead, and the saved chats hold a short reference to each: "idb:<key>".
 */
const STORE = 'pictures';
let database;

const open = () => (database ??= new Promise((resolve, reject) => {
  const request = indexedDB.open('neonic-pictures', 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
}));

async function run(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

/* A short name made from the picture itself, so the same picture always gets the same one. */
const names = new Map();
function refFor(data) {
  let ref = names.get(data);
  if (!ref) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < data.length; i++) hash = Math.imul(hash ^ data.charCodeAt(i), 0x01000193);
    ref = `idb:${data.length.toString(36)}-${(hash >>> 0).toString(36)}`;
    names.set(data, ref);
  }
  return ref;
}

/* The picture's data, or undefined where it isn't kept. */
export const readPicture = (ref) => run('readonly', (store) => store.get(ref));

/*
 * Writes `value` to localStorage with each picture moved to IndexedDB, then removes the pictures that nothing
 * saved refers to any more, such as those of a deleted chat.
 */
export function saveWithPictures(storageKey, value) {
  const used = new Map(); /* ref → data, or nothing where it is already stored */
  const text = JSON.stringify(value, (key, item) => {
    if (key !== 'src' || typeof item !== 'string') return item;
    if (item.startsWith('data:image/')) {
      const ref = refFor(item);
      used.set(ref, item);
      return ref;
    }
    if (item.startsWith('idb:') && !used.has(item)) used.set(item, undefined);
    return item;
  });
  localStorage.setItem(storageKey, text);
  run('readwrite', (store) => {
    const request = store.getAllKeys();
    request.onsuccess = () => {
      const kept = new Set(request.result);
      kept.forEach((ref) => { if (!used.has(ref)) store.delete(ref); });
      used.forEach((data, ref) => { if (data && !kept.has(ref)) store.put(data, ref); });
    };
    return request;
  }).catch((error) => console.warn('Pictures could not be saved:', error?.message));
}

/* The same data with every reference turned back into its picture, for the exported file. */
export async function withPictures(value) {
  const refs = [...new Set(JSON.stringify(value).match(/idb:[0-9a-z]+-[0-9a-z]+/g))];
  const found = new Map(await Promise.all(refs.map(async (ref) => [ref, await readPicture(ref).catch(() => undefined)])));
  return JSON.parse(JSON.stringify(value), (key, item) => (key === 'src' && found.get(item)) || item);
}

/* The clipboard only takes PNG, so whatever the picture is gets drawn and saved as one. */
async function toPng(src) {
  const image = new Image();
  image.crossOrigin = 'anonymous'; /* a linked picture can only be copied if its site allows it */
  image.src = src;
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight });
  canvas.getContext('2d').drawImage(image, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/png'));
}

/* The promise goes straight into the ClipboardItem, so the browser still counts this as part of the click. */
export const copyPicture = async (src) => navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(src) })]);

/* A drawn (SVG) picture as an address, three times its drawing size so it stays sharp. */
export function drawingUrl(svg) {
  const copy = svg.cloneNode(true);
  const { width, height } = svg.viewBox.baseVal;
  copy.setAttribute('width', width * 3);
  copy.setAttribute('height', height * 3);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
}
