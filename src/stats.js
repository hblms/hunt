// Counts visits and games with Google Analytics. Nothing about who is playing is sent, only what happened in the game.
// It works on the real address alone: not in tests, not on a computer where the game is being built.
const ID = 'G-5QBG415YEL', HOME = 'hblms.github.io';
const on = location.hostname === HOME && !/^#test/.test(location.hash);
const kind = /OculusBrowser|Quest/i.test(navigator.userAgent) ? 'headset' : matchMedia('(pointer: coarse)').matches ? 'phone' : 'computer';
window.dataLayer = window.dataLayer || []; function gtag() { window.dataLayer.push(arguments); }
if (on) {
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.append(s); gtag('js', new Date());
  gtag('set', 'user_properties', { device_kind: kind }); // the number of a battle in the address (#4821) is left out
  gtag('config', ID, { page_location: location.origin + location.pathname + location.search, allow_google_signals: false, allow_ad_personalization_signals: false });
}
/** Something happened. The names here are the names in the reports. */
export const track = (name, more = {}) => { const e = { device_kind: kind, ...more }; if (on) gtag('event', name, e); else (window.tracked ||= []).push([name, e]); };
