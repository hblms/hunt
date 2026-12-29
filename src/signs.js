// The pictures on the signs of the first menu. Each one is drawn in a space of 150 by 70, around the middle.
const SAND = '#f1d489', LEAF = '#a9cc83', BONE = '#f1ecdc', MAN = 'M-17 22v-12c0-13 7-18 17-18s17 5 17 18v12zM10-21a10 10 0 1 1-20 0a10 10 0 1 1 20 0z';
const man = (g, x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.fill(new Path2D(MAN)); g.restore(); }, line = (g, c, d) => { g.strokeStyle = c; g.stroke(new Path2D(d)); };
const ART = {
  one: (g) => man(g, 75, 42, 1.25, BONE), two: (g) => { man(g, 51, 42, 1.25, SAND); man(g, 99, 42, 1.25, LEAF); },
  keys: (g) => { line(g, LEAF, 'M8 18h80v38H8zM20 31h2m12 0h2m12 0h2m12 0h2m10 0h2M28 44h40'); line(g, SAND, 'M108 26a16 16 0 0 1 32 0v18a16 16 0 0 1-32 0zM124 20v10'); },
  vr: (g) => { line(g, SAND, 'M8 20h58v34H46l-9-10-9 10H8zM8 28q29-26 58 0'); line(g, LEAF, 'M88 12h54v36H88zM78 58h74M106 48v10m18-10v10'); },
  open: (g) => { line(g, SAND, 'M12 8h126v54H12z'); g.fillStyle = BONE; g.font = '700 40px Assistant, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText('4821', 75, 37); }, join: (g) => { g.fillStyle = LEAF; for (let i = 0; i < 9; i++) g.fillRect(42 + (i % 3) * 25, 3 + (i / 3 | 0) * 23, 17, 17); },
  turns: (g) => { man(g, 28, 44, 1.1, SAND); man(g, 122, 44, 1.1, LEAF); line(g, BONE, 'M55 27h38l-9-9m9 9l-9 9M95 48H57l9-9m-9 9l9 9'); },
};
export const art = (p, n, x, y, s = 1) => { const g = p.g; g.save(); g.translate(x - 75 * s, y - 35 * s); g.scale(s, s); g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; ART[n](g); g.restore(); };
