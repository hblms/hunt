// The pictures on the signs of the first menu. Each one is drawn in a space of 150 by 70, around the middle.
const SAND = '#f1d489', LEAF = '#a9cc83', BONE = '#f1ecdc', MAN = 'M-17 22v-12c0-13 7-18 17-18s17 5 17 18v12zM10-21a10 10 0 1 1-20 0a10 10 0 1 1 20 0z';
const man = (g, x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.fill(new Path2D(MAN)); g.restore(); }, line = (g, c, d) => { g.strokeStyle = c; g.stroke(new Path2D(d)); };
const ART = {
  /* the beach: a tank trap in the sand, and the sea behind it */
  beach: (g) => { line(g, '#a9d8e8', 'M6 22q11-10 22 0t22 0t22 0t22 0t22 0t22 0'); line(g, SAND, 'M10 62h130'); line(g, '#ff9a5a', 'M50 58L98 14M52 14l48 44M75 8v50'); }, armor: (g) => { line(g, BONE, 'M75 4q14 9 30 9v20q0 22-30 33q-30-11-30-33V13q16 0 30-9z'); line(g, LEAF, 'M62 34l10 10 17-19'); },
  one: (g) => man(g, 75, 42, 1.25, BONE), two: (g) => { man(g, 51, 42, 1.25, SAND); man(g, 99, 42, 1.25, LEAF); },
  keys: (g) => { line(g, LEAF, 'M8 18h80v38H8zM20 31h2m12 0h2m12 0h2m12 0h2m10 0h2M28 44h40'); line(g, SAND, 'M108 26a16 16 0 0 1 32 0v18a16 16 0 0 1-32 0zM124 20v10'); },
  vr: (g) => { line(g, SAND, 'M8 20h58v34H46l-9-10-9 10H8zM8 28q29-26 58 0'); line(g, LEAF, 'M88 12h54v36H88zM78 58h74M106 48v10m18-10v10'); },
  open: (g) => { line(g, SAND, 'M12 8h126v54H12z'); g.fillStyle = BONE; g.font = '700 40px Assistant, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText('4821', 75, 37); }, join: (g) => { g.fillStyle = LEAF; for (let i = 0; i < 9; i++) g.fillRect(42 + (i % 3) * 25, 3 + (i / 3 | 0) * 23, 17, 17); },
  cool: (g) => line(g, '#a9d8e8', 'M75 6v58M50 20l50 30M100 20l-50 30M66 11l9 8 9-8M66 59l9-8 9 8M49 31l11 1 0-12M101 39l-11-1 0 12M90 20v12l11-1M60 50v-12l-11 1'),
  road: (g) => { line(g, SAND, 'M8 24h70V8h30l18 18h16v22H8z'); line(g, LEAF, 'M82 24h30M24 24V6M14 6h22'); for (const x of [34, 116]) { g.fillStyle = BONE; g.beginPath(); g.arc(x, 52, 12, 0, 7); g.fill(); } },
  air: (g) => { line(g, SAND, 'M10 34q14-13 44-13h56l16-17h12l-7 27-58 8H36q-19 0-26-5z'); line(g, BONE, 'M66 32L44 54h20l34-22'); line(g, LEAF, 'M130 22l18 6M134 30l14 5'); },
  snow: (g) => { line(g, SAND, 'M14 34h34l12-16h28l14 16h22l12 12M22 34v14h86'); line(g, BONE, 'M10 58h112q14 0 18-13M34 48v10M96 48v10'); line(g, '#a9d8e8', 'M14 6v14M8 9.500l12 7M20 9.500l-12 7M128 4v14M122 7.500l12 7M134 7.500l-12 7'); },
  bell: (g) => { line(g, SAND, 'M44 28h36q22 0 26 20H58q-14 0-18-10zM42 32L12 26v-10M80 28v20'); line(g, BONE, 'M20 10h104M72 10v18'); line(g, LEAF, 'M52 60h58M66 48v12M94 48v12'); },
  rail: (g) => { line(g, SAND, 'M12 46V26h30V12h34v14h42l16 20zM52 20h14'); for (const x of [30, 56, 92, 116]) { g.fillStyle = BONE; g.beginPath(); g.arc(x, 52, 8, 0, 7); g.fill(); } line(g, LEAF, 'M4 64h142'); },
  ship: (g) => { line(g, SAND, 'M6 36h138l-14 24H20z'); line(g, BONE, 'M58 36V20h40v16M70 20V6h12v14'); line(g, LEAF, 'M6 34V16M0 16h20'); },
  fast: (g) => { for (const y of [15, 35, 55]) { line(g, SAND, `M66 ${y - 6}h24q14 0 20 6q-6 6-20 6h-24z`); line(g, BONE, `M${y === 35 ? 24 : 36} ${y}H54`); } },
  wide: (g) => line(g, '#ff9a5a', 'M75 2l8 18 19-11-6 20 24 4-22 10 13 18-22-7-5 14-10-13-16 11 1-19-24 1 18-15-17-16 23 3z'),
  wall: (g) => line(g, BONE, 'M28 8h94v54H28zM28 26h94M28 44h94M60 8v18M92 8v18M44 26v18M76 26v18M108 26v18M60 44v18M92 44v18'),
  shells: (g) => { for (const x of [42, 75, 108]) { line(g, SAND, `M${x - 10} 62V30q0-16 10-24q10 8 10 24v32z`); line(g, LEAF, `M${x - 10} 46h20`); } },
  fix: (g) => { g.fillStyle = LEAF; g.fill(new Path2D('M65 6h20v19h19v20h-19v19h-20v-19h-19v-20h19z')); },
  turns: (g) => { man(g, 28, 44, 1.1, SAND); man(g, 122, 44, 1.1, LEAF); line(g, BONE, 'M55 27h38l-9-9m9 9l-9 9M95 48H57l9-9m-9 9l9 9'); },
};
export const art = (p, n, x, y, s = 1) => { const g = p.g; g.save(); g.translate(x - 75 * s, y - 35 * s); g.scale(s, s); g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; ART[n](g); g.restore(); };
