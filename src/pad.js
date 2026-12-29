// The battle with fingers: dragging anywhere moves the mark, and firing has buttons of its own. A finger that holds the fire button can aim too, by sliding.
const $ = (id) => document.getElementById(id), done = () => { try { return !!localStorage.getItem('hunt-drag'); } catch { return false; } };
export function pad({ ptr, beach, fort, big, touch, view }) {
  const me = { on: false, touch: false, fire: false }, at = new Map(), fire = $('fire'), shell = $('shell'), hint = $('drag'); let far = 0, ammo = -1; if (done()) hint.classList.add('done');
  const down = (e) => { if (me.on) at.set(e.pointerId, [e.clientX, e.clientY]); };
  const move = (e) => { const p = at.get(e.pointerId); if (!p || !me.on) return; const dx = e.clientX - p[0], dy = e.clientY - p[1], calm = beach.aimed ? .62 : 1, far1 = Math.hypot(dx, dy), k = calm * (1.05 + Math.min(.9, far1 / 26)); /* slow for a careful move, quick for a flick, and slower on a target */
    p[0] = e.clientX; p[1] = e.clientY; ptr.x = Math.max(-.97, Math.min(.97, ptr.x + dx * k * 2 / innerWidth)); ptr.y = Math.max(-.85, Math.min(.95, ptr.y - dy * k * 2 / innerHeight)); if (far < 160 && (far += far1) >= 160) { hint.classList.add('done'); try { localStorage.setItem('hunt-drag', 1); } catch { /* private browsing */ } } };
  const up = (e) => at.delete(e.pointerId); view.addEventListener('pointerdown', down); addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, up);
  const press = (b, on, off) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); b.classList.add('on'); down(e); on(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('on'); off?.(); }); };
  press(fire, () => { me.fire = true; }, () => { me.fire = false; }); press(shell, () => { if (fort()) big(); });
  me.frame = () => { me.touch = touch(); const on = me.touch && fort(); if (on !== me.on) { me.on = on; document.body.classList.toggle('fight', on); at.clear(); me.fire = false; beach.trigger = false; if (on) ptr.set(0, .06); else fire.classList.remove('on'); beach.mine.help = on ? .012 : 0; } if (!on) return; beach.trigger = me.fire; if (ammo !== beach.ammo) { ammo = beach.ammo; shell.lastElementChild.textContent = ammo; shell.classList.toggle('none', !ammo); } };
  return me;
}
