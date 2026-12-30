// What the bunker can be given between two waves. Each one is small, and most can be taken more than once.
export const PERKS = {
  cool: { name: 'קנים קרים', note: 'מתחממים לאט יותר', max: 3 }, fast: { name: 'ירי מהיר', note: 'יותר כדורים בשנייה', max: 3 }, wide: { name: 'פיצוץ גדול', note: 'הפגז פוגע רחב יותר', max: 2 },
  wall: { name: 'קיר עבה', note: 'פחות נזק מכל פגיעה', max: 3 }, shells: { name: 'עוד פגזים', note: '4 עכשיו, ואחד בכל גל', max: 2 }, fix: { name: 'תיקון', note: 'הבונקר מקבל 30%', max: 99 },
};
/** On a pickup, a ship or a plane there is no wall and there are no waves. */
const RIDE = { wall: { name: 'מיגון', pic: 'armor' }, shells: { note: '4 עכשיו, ואחד בכל חיזוק' }, fix: { note: 'מתקן 30% מהנזק' } };
export const perk = (k, ride) => PERKS[k] && { pic: k, ...PERKS[k], ...(ride ? RIDE[k] : null) };
/** Three different ones that can help right now. A repair is always among them when the bunker is in a bad state. */
export function offer(up, health, ammo) {
  const can = Object.keys(PERKS).filter((k) => (up[k] || 0) < PERKS[k].max && (k !== 'fix' || health < 80) && (k !== 'shells' || ammo < 7)); for (let i = can.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [can[i], can[j]] = [can[j], can[i]]; }
  const three = can.slice(0, 3); if (health < 45 && !three.includes('fix')) three[0] = 'fix'; return three;
}
