// Keeps the game smooth on a weak phone or computer. Every step draws a little less; what was needed last time is remembered, so the next visit starts there.
// (A headset has steps of its own, in main.js: there the picture is drawn by the headset's rules.)
import { track, handheld, worn } from './stats.js';
const STEPS = [{ dots: 2, shade: 2048, grass: 1, smoke: 5.5, air: 1 }, { dots: 1.5, shade: 1024, grass: .8, smoke: 3.4, air: 1 }, { dots: 1.2, shade: 1024, grass: .55, smoke: 2.4, air: .7 }, { dots: 1, shade: 0, grass: .45, smoke: 1.8, air: .5 }, { dots: .75, shade: 0, grass: .3, smoke: 1.4, air: .34, plain: true }], KEY = 'hunt-ease', GOOD = 50, WINDOW = 1600;
const weak = () => (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4, before = () => { try { const v = localStorage.getItem(KEY); return v === null ? null : +v; } catch { return null; } };
/** A weak phone, or a slow network, gets the photographs in half the size. */
export const light = () => { if (worn) return true; if (!handheld) return false; const c = navigator.connection; return (before() ?? 0) >= 2 || weak() || !!c && (c.saveData || (c.effectiveType && c.effectiveType !== '4g') || (c.downlink > 0 && c.downlink < 3)); };
export function ease({ renderer, world, blast, resize }) {
  const saved = before(), guess = !handheld ? 0 : weak() ? 2 : (navigator.deviceMemory || 8) <= 4 ? 1 : 0;
  const me = { step: -1, stop: false }, seen = []; let n = 0, t = 0, rest = 2500, first = 0, from = 0;
  me.set = (k, keep = true) => { k = Math.max(0, Math.min(STEPS.length - 1, k)); if (k === me.step) return; const s = STEPS[k]; me.step = k; renderer.setPixelRatio(Math.min(devicePixelRatio, s.dots)); world.place.shade?.(s.shade, me.live); world.place.bumps?.(!s.plain); world.mead?.fill(s.grass); world.road?.fill(s.grass); world.snow?.fill(s.grass); world.bell?.fill(s.grass); world.rail?.fill(s.grass); world.sky?.fill(s.air); blast.room = s.smoke; resize(); rest = 1500; n = t = 0; if (keep) try { localStorage.setItem(KEY, k); } catch { /* private browsing */ } };
  /** Told how long every frame took. on: a game is running, and the page is in front. */
  me.frame = (ms, on) => {
    if (me.stop || !on || ms > 250) { n = t = 0; rest = Math.max(rest, 700); return; } if (rest > 0) { rest -= ms; return; } n++; t += ms; if (t < WINDOW) return; const fps = n / t * 1000; n = t = 0; seen.push(fps); me.fps = fps;
    // some phones hold every page at 30 to save the battery. Drawing less does not help there, so after two steps without any gain everything goes back
    if (first && me.step - from >= 2 && fps < first * 1.08) { me.stop = true; track('slow', { step: 'no gain', fps: Math.round(fps) }); me.set(from); return; }
    if (fps >= GOOD || me.step >= STEPS.length - 1) return; if (!first) { first = fps; from = me.step; } track('slow', { step: me.step + 1, fps: Math.round(fps) }); me.set(me.step + 1);
  };
  me.begin = () => { me.set(saved ?? guess, false); me.live = true; }; return me;
}
