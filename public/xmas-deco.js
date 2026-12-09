/* Christmas decoration shared by the site and the app: a pine-garland rope across the top (bows, baubles, pine cones, lights)
   and a Christmas tree with gift boxes in the bottom corner. Both are pictures drawn here (SVG) and handed to the page as CSS
   variables (--xm-garland, --xm-tree); the page's own CSS puts them BEHIND its content, so text and buttons sit on top.
   window.XmasDeco.on() / .off(). Decoration only: it never takes a tap, and an error here can never break the page. */
(function () {
  'use strict';
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }   // the same picture every time
  function f(n) { return Math.round(n * 10) / 10; }

  /* ── the garland: one swag 240 wide, repeated across the page ── */
  function garland() {
    seed = 11;
    var W = 240, H = 106, s = '';
    var y = function (x) { var t = x / W; return 10 + 44 * 4 * t * (1 - t); };   // a hanging rope: high at the ends, low in the middle
    var needles = function (col, len, n, w) {
      var out = '';
      for (var i = 0; i < n; i++) {
        var x = rnd() * W, cy = y(x) + (rnd() - 0.5) * 10, a = rnd() * Math.PI * 2, l = len * (0.6 + rnd() * 0.6);
        out += 'M' + f(x) + ' ' + f(cy) + 'l' + f(Math.cos(a) * l) + ' ' + f(Math.sin(a) * l);
      }
      return '<path d="' + out + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" fill="none"/>';
    };
    // the rope of pine: dark needles underneath, lighter ones on top, a little snow
    s += '<path d="M0 10 Q120 98 240 10" stroke="#0b3d1f" stroke-width="15" fill="none" stroke-linecap="round"/>';
    s += needles('#0f5130', 9, 260, 2.2) + needles('#16743f', 8, 220, 1.8) + needles('#2a9a55', 6, 140, 1.3) + needles('#e8f5ee', 3, 26, 1.1);
    // little lights along the rope (they twinkle)
    var cols = ['#fde047', '#ef4444', '#38bdf8', '#f472b6', '#a3e635'];
    for (var i = 1; i < 12; i++) {
      var x = i * 20, c = cols[i % cols.length], d = (i * 0.37 % 1.6).toFixed(2);
      s += '<g><circle cx="' + x + '" cy="' + f(y(x) + 3) + '" r="4.5" fill="' + c + '" opacity=".28"><animate attributeName="opacity" values=".1;.45;.1" dur="1.6s" begin="-' + d + 's" repeatCount="indefinite"/></circle>' +
        '<circle cx="' + x + '" cy="' + f(y(x) + 3) + '" r="2.1" fill="' + c + '"><animate attributeName="opacity" values=".55;1;.55" dur="1.6s" begin="-' + d + 's" repeatCount="indefinite"/></circle></g>';
    }
    // pine cones
    [[64, 1], [176, -1]].forEach(function (p) {
      var x = p[0], cy = y(x) + 6;
      s += '<g transform="translate(' + x + ' ' + f(cy) + ') rotate(' + (p[1] * 18) + ')"><ellipse rx="5" ry="8" fill="#6b3f1d"/><path d="M-4 -3h8M-4.5 1h9M-3.5 5h7" stroke="#3f2410" stroke-width="1.2"/></g>';
    });
    // baubles hanging from the lowest part
    [[100, 22, '#dc2626', '#fca5a5'], [120, 34, '#f59e0b', '#fde68a'], [140, 22, '#2563eb', '#93c5fd']].forEach(function (b) {
      var x = b[0], top = y(x) + 4, r = 8;
      s += '<path d="M' + x + ' ' + f(top) + 'v' + (b[1] - r) + '" stroke="#d4af37" stroke-width="1"/>' +
        '<rect x="' + (x - 2.5) + '" y="' + f(top + b[1] - r - 3) + '" width="5" height="4" rx="1" fill="#d4af37"/>' +
        '<circle cx="' + x + '" cy="' + f(top + b[1]) + '" r="' + r + '" fill="' + b[2] + '"/>' +
        '<circle cx="' + (x - 3) + '" cy="' + f(top + b[1] - 3) + '" r="2.4" fill="' + b[3] + '" opacity=".85"/>';
    });
    // a red bow where two swags meet (half at each edge, so the repeat joins into one bow)
    var bow = function (x) {
      return '<g transform="translate(' + x + ' 12)"><path d="M0 0 C-14 -12 -22 2 -10 6 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1"/>' +
        '<path d="M0 0 C14 -12 22 2 10 6 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1"/>' +
        '<path d="M-2 3 L-9 26 L-4 23 L-1 28 Z" fill="#b91c1c"/><path d="M2 3 L9 26 L4 23 L1 28 Z" fill="#b91c1c"/>' +
        '<circle r="4" fill="#ef4444" stroke="#991b1b" stroke-width="1"/></g>';
    };
    s += bow(0) + bow(W);
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + s + '</svg>';
  }

  /* ── the tree with gift boxes: shaded branches, glossy baubles, a string of lights, a glowing star, 3D presents ── */
  function tree() {
    seed = 23;
    var cx = 110, s = '<defs>' +
      '<linearGradient id="xmT" x1="0" x2="1"><stop offset="0" stop-color="#2f9e5b"/><stop offset=".45" stop-color="#1b7a40"/><stop offset="1" stop-color="#0b4a25"/></linearGradient>' +
      '<linearGradient id="xmT2" x1="0" x2="1"><stop offset="0" stop-color="#3fb66c"/><stop offset=".5" stop-color="#22884a"/><stop offset="1" stop-color="#0f5a2e"/></linearGradient>' +
      '<radialGradient id="xmSt" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff9d6"/><stop offset=".35" stop-color="#fde047" stop-opacity=".75"/><stop offset="1" stop-color="#fde047" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="xmGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="#d97706"/></linearGradient>' +
      '<linearGradient id="xmTrunk" x1="0" x2="1"><stop offset="0" stop-color="#8b5a2b"/><stop offset="1" stop-color="#4a2c12"/></linearGradient>' +
      '<radialGradient id="xmSh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>';
    var balls = [['#ef4444', '#7f1d1d'], ['#3b82f6', '#1e3a8a'], ['#f59e0b', '#92400e'], ['#ec4899', '#831843'], ['#a855f7', '#4c1d95'], ['#e5e7eb', '#6b7280']];
    balls.forEach(function (b, i) { s += '<radialGradient id="xmB' + i + '" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".18" stop-color="' + b[0] + '"/><stop offset="1" stop-color="' + b[1] + '"/></radialGradient>'; });
    s += '</defs>';
    // soft shadow on the floor
    s += '<ellipse cx="' + cx + '" cy="270" rx="104" ry="10" fill="url(#xmSh)"/>';
    // trunk
    s += '<rect x="' + (cx - 11) + '" y="222" width="22" height="30" rx="3" fill="url(#xmTrunk)"/>';
    // five tiers, each a full shape with a scalloped hem, lighter on the left, darker on the right, a dusting of snow on the hem
    var tiers = [[14, 66, 40], [44, 106, 56], [78, 148, 72], [114, 190, 88], [152, 232, 104]];
    tiers.forEach(function (t, i) {
      var top = t[0], bot = t[1], half = t[2], n = 6 + i * 2, hem = '';
      for (var k = n; k >= 0; k--) {
        var x = cx - half + 2 * half * k / n, xm = x + half / n;
        hem += (k === n ? 'L' + f(x) + ' ' + bot : 'Q' + f(xm) + ' ' + f(bot + 9) + ' ' + f(x) + ' ' + bot) + ' ';
      }
      s += '<path d="M' + cx + ' ' + (top - 18) + ' C' + (cx + half * 0.35) + ' ' + f(top + (bot - top) * 0.35) + ' ' + (cx + half * 0.8) + ' ' + f(bot - 14) + ' ' + (cx + half) + ' ' + bot + ' ' + hem +
        'C' + (cx - half * 0.8) + ' ' + f(bot - 14) + ' ' + (cx - half * 0.35) + ' ' + f(top + (bot - top) * 0.35) + ' ' + cx + ' ' + (top - 18) + 'Z" fill="url(#' + (i % 2 ? 'xmT2' : 'xmT') + ')"/>';
      // needle texture: short strokes along the tier
      var nd = '';
      for (var j = 0; j < 26 + i * 8; j++) {
        var yy = top + (bot - top) * (0.25 + rnd() * 0.7), w = half * (yy - top + 18) / (bot - top + 18), xx = cx + (rnd() * 2 - 1) * w * 0.9, a = (rnd() * 0.8 + 0.35) * (xx < cx ? -1 : 1);
        nd += 'M' + f(xx) + ' ' + f(yy) + 'l' + f(Math.sin(a) * 6) + ' ' + f(Math.cos(a) * 5);
      }
      s += '<path d="' + nd + '" stroke="#5cd08a" stroke-width="1.2" stroke-linecap="round" opacity=".35" fill="none"/>';
      s += '<path d="M' + (cx - half + 4) + ' ' + (bot + 1) + ' Q' + cx + ' ' + (bot + 10) + ' ' + (cx + half - 4) + ' ' + (bot + 1) + '" stroke="#f8fafc" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".7"/>';
    });
    // One continuous snake-shaped light string winds from the tree top to the bottom.
    var snake = [
      [cx, 38], [cx-24, 48], [cx-37, 61], [cx-20, 72], [cx+15, 82], [cx+39, 94],
      [cx+24, 106], [cx-10, 116], [cx-48, 130], [cx-54, 143], [cx-24, 154], [cx+20, 165],
      [cx+57, 178], [cx+60, 190], [cx+27, 202], [cx-18, 213], [cx-67, 226], [cx-78, 238]
    ];
    var snakePath = 'M' + snake[0][0] + ' ' + snake[0][1];
    for (var si = 1; si < snake.length; si++) {
      var prev = snake[si - 1], cur = snake[si], midx = (prev[0] + cur[0]) / 2, midy = (prev[1] + cur[1]) / 2;
      snakePath += ' Q' + prev[0] + ' ' + cur[1] + ' ' + midx + ' ' + midy;
    }
    snakePath += ' T' + snake[snake.length - 1][0] + ' ' + snake[snake.length - 1][1];
    s += '<path d="' + snakePath + '" stroke="#103f25" stroke-width="2.2" fill="none" opacity=".95" stroke-linecap="round"/>';
    var lc = ['#fde047', '#f87171', '#60a5fa', '#f472b6', '#a3e635', '#fff'];
    for (var li = 0; li < snake.length; li++) {
      var x = snake[li][0], y = snake[li][1], c = lc[li % lc.length], d = (li * .19 % 2).toFixed(2);
      s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="6.2" fill="' + c + '" opacity=".3"><animate attributeName="opacity" values=".08;.55;.08" dur="1.7s" begin="-' + d + 's" repeatCount="indefinite"/></circle>' +
        '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="2.8" fill="' + c + '"><animate attributeName="opacity" values=".55;1;.55" dur="1.7s" begin="-' + d + 's" repeatCount="indefinite"/></circle>';
    }
    // glossy baubles with little gold caps
    [[cx - 14, 74], [cx + 18, 66], [cx + 2, 104], [cx - 30, 116], [cx + 34, 110], [cx - 8, 150], [cx + 26, 150], [cx - 46, 158], [cx + 54, 160], [cx + 6, 192], [cx - 30, 196], [cx + 42, 196], [cx - 64, 206], [cx + 72, 210], [cx - 12, 232], [cx + 26, 232]].forEach(function (p, i) {
      var r = i % 3 ? 6.5 : 7.5;
      s += '<rect x="' + (p[0] - 2) + '" y="' + (p[1] - r - 3) + '" width="4" height="3.5" rx="1" fill="url(#xmGold)"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="url(#xmB' + (i % balls.length) + ')"/>';
    });
    // the star with its glow
    s += '<circle cx="' + cx + '" cy="0" r="26" fill="url(#xmSt)"><animate attributeName="r" values="20;28;20" dur="2.6s" repeatCount="indefinite"/></circle>' +
      '<polygon points="110,-17 115.3,-4.3 129,-3.3 118.5,5.5 121.8,19 110,11.7 98.2,19 101.5,5.5 91,-3.3 104.7,-4.3" fill="url(#xmGold)" stroke="#b45309" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<polygon points="110,-10 112.5,-3 110,0 107.5,-3" fill="#fffbe6" opacity=".8"/>';
    // presents: front face, darker side, lighter lid, satin ribbon and a two-loop bow
    var gift = function (x, y, w, h, dpt, c1, c2, c3, rib, rib2) {
      var g = '<g>';
      g += '<path d="M' + (x + w) + ' ' + y + ' l' + dpt + ' ' + (-dpt * 0.6) + ' v' + h + ' l' + (-dpt) + ' ' + (dpt * 0.6) + 'Z" fill="' + c2 + '"/>';            // side
      g += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c1 + '"/>';                                                                 // front
      g += '<path d="M' + x + ' ' + y + ' l' + dpt + ' ' + (-dpt * 0.6) + ' h' + w + ' l' + (-dpt) + ' ' + (dpt * 0.6) + 'Z" fill="' + c3 + '"/>';                     // lid
      g += '<rect x="' + (x + w / 2 - 3.5) + '" y="' + y + '" width="7" height="' + h + '" fill="' + rib + '"/>';                                                        // ribbon down the front
      g += '<path d="M' + (x + w / 2 - 3.5) + ' ' + y + ' l' + dpt + ' ' + (-dpt * 0.6) + ' h7 l' + (-dpt) + ' ' + (dpt * 0.6) + 'Z" fill="' + rib2 + '"/>';          // ribbon on the lid
      g += '<path d="M' + (x + w) + ' ' + (y + h / 2 - 3) + ' l' + dpt + ' ' + (-dpt * 0.6) + ' v6 l' + (-dpt) + ' ' + (dpt * 0.6) + 'Z" fill="' + rib2 + '"/>';      // ribbon round the side
      var bx = x + w / 2 + dpt / 2, by = y - dpt * 0.3;
      g += '<path d="M' + bx + ' ' + by + ' C' + (bx - 16) + ' ' + (by - 14) + ' ' + (bx - 17) + ' ' + (by + 3) + ' ' + bx + ' ' + by + 'Z" fill="' + rib + '" stroke="' + rib2 + '" stroke-width=".8"/>' +
        '<path d="M' + bx + ' ' + by + ' C' + (bx + 16) + ' ' + (by - 14) + ' ' + (bx + 17) + ' ' + (by + 3) + ' ' + bx + ' ' + by + 'Z" fill="' + rib + '" stroke="' + rib2 + '" stroke-width=".8"/>' +
        '<circle cx="' + bx + '" cy="' + by + '" r="3" fill="' + rib2 + '"/>';
      g += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff" opacity=".07"/></g>';
      return g;
    };
    s += gift(10, 226, 44, 36, 10, '#c81e1e', '#8f1414', '#e84a4a', '#fcd34d', '#d4a017');
    s += gift(150, 232, 40, 30, 9, '#15803d', '#0f5a2b', '#22a352', '#f8fafc', '#cbd5e1');
    s += gift(52, 246, 34, 22, 8, '#1d4ed8', '#163a9e', '#3b6ff0', '#f9a8d4', '#db2777');
    s += gift(118, 248, 30, 20, 8, '#d97706', '#a35a05', '#f59e0b', '#dc2626', '#991b1b');
    s += gift(186, 252, 22, 16, 6, '#7c3aed', '#5b21b6', '#9461f5', '#fde047', '#ca8a04');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="292" viewBox="0 -30 220 304">' + s + '</svg>';
  }

  var css = function (svg) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'; };
  var cache = null;
  window.XmasDeco = {
    on: function () {
      try {
        if (!cache) cache = { g: css(garland()), t: css(tree()) };
        var r = document.documentElement.style;
        r.setProperty('--xm-garland', cache.g); r.setProperty('--xm-tree', cache.t);
        document.documentElement.classList.add('xmas-deco');
      } catch (e) {}
    },
    off: function () {
      try { var r = document.documentElement.style; r.removeProperty('--xm-garland'); r.removeProperty('--xm-tree'); document.documentElement.classList.remove('xmas-deco'); } catch (e) {}
    },
    _svg: { garland: garland, tree: tree }
  };
})();
