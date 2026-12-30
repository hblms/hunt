// Games that were left in the middle, one of each kind. They stay on this device.
const KEY = 'hunt-saves', MONTH = 30 * 864e5;
export const saves = () => { try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in s) if (!s[k]?.round || Date.now() - s[k].at > MONTH) delete s[k]; return s; } catch { return {}; } };
const put = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
export const keep = (k, v) => put({ ...saves(), [k]: { ...v, at: Date.now() } });
export const forget = (k) => { const s = saves(); if (s[k]) { delete s[k]; put(s); } };
/** The one that was played last. */
export const latest = () => { const s = saves(); return Object.keys(s).sort((a, b) => s[b].at - s[a].at)[0]; };
