/* Seasonal artwork shared by the site and the app (drawn here as SVG, no image files):
     SeasonArt.fig(id)  — the big floating figure for each celebration, standing where the Christmas tree stands
                          (Christmas keeps its tree from /xmas-deco.js): New Year bells, a carved pumpkin, an Easter basket,
                          a ribboned heart, an Eid lantern under the crescent, the Kenyan flag.
     SeasonArt.card(id) — a full picture for the greeting card at the top of the app's Home: Father Christmas with his gifts
                          on a snowy night, and New Year fireworks with two glasses of champagne.
     SeasonArt.css(svg) — the picture as a CSS url(). Decoration only: nothing here takes a tap. */
(function () {
  'use strict';
  function wrap(vb, inner, w, h) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="' + vb + '">' + inner + '</svg>'; }
  function spark(x, y, r, c, dl) {   // a four-point twinkle
    return '<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="' + c + '"><animate attributeName="opacity" values=".2;1;.2" dur="2.2s" begin="-' + dl + 's" repeatCount="indefinite"/></path>';
  }
  var SH = '<radialGradient id="saSh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>';

  /* ── New Year: two golden jingle bells under a satin bow, swinging, with sparkles ── */
  function bells() {
    var d = '<defs>' + SH +
      '<radialGradient id="saBg" cx=".32" cy=".28" r=".85"><stop offset="0" stop-color="#fffbe0"/><stop offset=".22" stop-color="#fde68a"/><stop offset=".55" stop-color="#f5b70a"/><stop offset="1" stop-color="#8a4b06"/></radialGradient>' +
      '<linearGradient id="saBr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fcd34d"/><stop offset="1" stop-color="#92400e"/></linearGradient>' +
      '<linearGradient id="saRib" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f87171"/><stop offset=".5" stop-color="#dc2626"/><stop offset="1" stop-color="#7f1d1d"/></linearGradient>' +
      '<linearGradient id="saLf" x1="0" x2="1"><stop offset="0" stop-color="#22c55e"/><stop offset="1" stop-color="#14532d"/></linearGradient></defs>';
    function bell(x, y, a0, a1, dl) {
      return '<g transform="translate(' + x + ' ' + y + ')"><g><animateTransform attributeName="transform" type="rotate" values="' + a0 + ';' + a1 + ';' + a0 + '" dur="2.6s" begin="-' + dl + 's" repeatCount="indefinite"/>' +
        '<path d="M-3 -4h6v10h-6z" fill="url(#saBr)"/>' +
        '<path d="M0 4C-30 4-37 34-39 72C-41 96-53 106-60 113H60C53 106 41 96 39 72C37 34 30 4 0 4Z" fill="url(#saBg)" stroke="#8a4b06" stroke-width="1.2"/>' +
        '<path d="M-22 22C-30 40-31 70-36 96" stroke="#fffbe6" stroke-width="5" stroke-linecap="round" opacity=".55" fill="none"/>' +
        '<path d="M-36 84Q0 96 36 84" stroke="#b45309" stroke-width="2" fill="none" opacity=".6"/>' +
        '<ellipse cx="0" cy="113" rx="60" ry="11" fill="#d97706" stroke="#8a4b06" stroke-width="1.2"/>' +
        '<ellipse cx="0" cy="115" rx="49" ry="7" fill="#4a2504"/>' +
        '<circle cx="0" cy="124" r="10" fill="url(#saBg)" stroke="#8a4b06"/><circle cx="-3" cy="121" r="3" fill="#fff" opacity=".7"/></g></g>';
    }
    var s = d + '<ellipse cx="110" cy="276" rx="90" ry="9" fill="url(#saSh)"/>' +
      bell(60, 104, -16, -6, 0) + bell(160, 108, 14, 5, 1.3) +
      // holly behind the bow
      '<path d="M110 70C88 52 70 60 62 50C74 48 80 36 96 44C100 52 106 60 110 70Z" fill="url(#saLf)"/><path d="M110 70C132 52 150 60 158 50C146 48 140 36 124 44C120 52 114 60 110 70Z" fill="url(#saLf)"/>' +
      '<circle cx="103" cy="58" r="6" fill="#dc2626"/><circle cx="117" cy="58" r="6" fill="#b91c1c"/><circle cx="110" cy="50" r="6" fill="#ef4444"/><circle cx="108" cy="48" r="2" fill="#fff" opacity=".7"/>' +
      // ribbons down to the bells
      '<path d="M104 74L64 106" stroke="url(#saRib)" stroke-width="7" stroke-linecap="round"/><path d="M116 74L158 110" stroke="url(#saRib)" stroke-width="7" stroke-linecap="round"/>' +
      // the bow
      '<path d="M110 70C86 44 60 58 78 78C88 88 102 80 110 70Z" fill="url(#saRib)" stroke="#7f1d1d" stroke-width="1"/><path d="M110 70C134 44 160 58 142 78C132 88 118 80 110 70Z" fill="url(#saRib)" stroke="#7f1d1d" stroke-width="1"/>' +
      '<path d="M84 64C92 60 100 64 106 70" stroke="#fecaca" stroke-width="2.5" fill="none" opacity=".7" stroke-linecap="round"/>' +
      '<rect x="101" y="62" width="18" height="17" rx="6" fill="#b91c1c" stroke="#7f1d1d"/>' +
      spark(30, 40, 9, '#fde68a', 0) + spark(192, 34, 11, '#fff', .7) + spark(196, 150, 7, '#fde68a', 1.4) + spark(22, 160, 8, '#fff', 1.9) + spark(110, 18, 7, '#fde68a', 1.1);
    return wrap('0 0 220 290', s, 220, 290);
  }

  /* ── Halloween: a ribbed pumpkin with a glowing carved face, a vine and a bat ── */
  function pumpkin() {
    var s = '<defs>' + SH +
      '<radialGradient id="saPk" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffc46b"/><stop offset=".45" stop-color="#f97316"/><stop offset="1" stop-color="#7c2d12"/></radialGradient>' +
      '<radialGradient id="saPk2" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#ffb04d"/><stop offset=".6" stop-color="#ea580c"/><stop offset="1" stop-color="#6b2410"/></radialGradient>' +
      '<radialGradient id="saFire" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#fde047"/><stop offset="1" stop-color="#f59e0b"/></radialGradient>' +
      '<linearGradient id="saStem" x1="0" x2="1"><stop offset="0" stop-color="#65a30d"/><stop offset="1" stop-color="#3f2a10"/></linearGradient></defs>' +
      '<ellipse cx="110" cy="272" rx="96" ry="10" fill="url(#saSh)"/>' +
      '<ellipse cx="58" cy="196" rx="44" ry="70" fill="url(#saPk2)"/><ellipse cx="162" cy="196" rx="44" ry="70" fill="url(#saPk2)"/>' +
      '<ellipse cx="84" cy="196" rx="46" ry="76" fill="url(#saPk)"/><ellipse cx="136" cy="196" rx="46" ry="76" fill="url(#saPk)"/>' +
      '<ellipse cx="110" cy="196" rx="40" ry="78" fill="url(#saPk)"/>' +
      '<path d="M70 140C62 170 62 220 72 252" stroke="#fed7aa" stroke-width="4" opacity=".4" fill="none" stroke-linecap="round"/>' +
      '<path d="M104 124C100 110 102 96 112 84C118 82 122 86 120 92C114 100 114 112 118 124Z" fill="url(#saStem)"/>' +
      '<path d="M118 100C140 80 160 92 150 108C142 120 128 104 118 100Z" fill="#4d7c0f"/><path d="M124 104C134 98 142 100 146 106" stroke="#a3e635" stroke-width="1.2" fill="none"/>' +
      '<path d="M100 104C86 92 76 104 84 112C90 118 96 108 92 104" stroke="#3f6212" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      // the carved face, glowing (flickers)
      '<g fill="url(#saFire)" stroke="#7c2d12" stroke-width="1.5"><animate attributeName="opacity" values="1;.78;1;.88;1" dur="1.7s" repeatCount="indefinite"/>' +
      '<path d="M72 170L96 162L90 190Z"/><path d="M148 170L124 162L130 190Z"/><path d="M110 192L118 206H102Z"/>' +
      '<path d="M62 214C80 246 140 246 158 214L146 222L136 214L126 226L110 216L94 226L84 214L74 222Z"/></g>' +
      // a bat
      '<g transform="translate(176 54)"><animateTransform attributeName="transform" type="translate" values="176 54;166 44;176 54" dur="3.2s" repeatCount="indefinite"/>' +
      '<path d="M0 0C-8-10-20-10-28-4C-22-4-20 2-22 6C-16 2-10 4-6 8C-4 4-2 2 0 2C2 2 4 4 6 8C10 4 16 2 22 6C20 2 22-4 28-4C20-10 8-10 0 0Z" fill="#1f1235"/><circle cx="-2" cy="1" r="1" fill="#fde047"/><circle cx="2" cy="1" r="1" fill="#fde047"/></g>';
    return wrap('0 0 220 290', s, 220, 290);
  }

  /* ── Easter: a woven basket of painted eggs on spring grass, a bow on the handle ── */
  function basket() {
    function egg(x, y, rot, c1, c2, band) {
      var id = 'saE' + x;
      return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')"><defs><radialGradient id="' + id + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></radialGradient></defs>' +
        '<path d="M0 -34C18 -34 26 -6 26 10C26 26 14 36 0 36C-14 36-26 26-26 10C-26-6-18-34 0-34Z" fill="url(#' + id + ')"/>' +
        '<path d="M-24 2L-16 -6L-8 2L0 -6L8 2L16 -6L24 2" stroke="' + band + '" stroke-width="3.2" fill="none" stroke-linejoin="round"/>' +
        '<path d="M-25 14H25" stroke="' + band + '" stroke-width="2.4"/><circle cx="-10" cy="24" r="2.4" fill="' + band + '"/><circle cx="0" cy="26" r="2.4" fill="' + band + '"/><circle cx="10" cy="24" r="2.4" fill="' + band + '"/>' +
        '<ellipse cx="-9" cy="-16" rx="5" ry="9" fill="#fff" opacity=".35" transform="rotate(-20 -9 -16)"/></g>';
    }
    var s = '<defs>' + SH + '<linearGradient id="saWv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d4a373"/><stop offset=".5" stop-color="#a16207"/><stop offset="1" stop-color="#5c3a10"/></linearGradient>' +
      '<linearGradient id="saGr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#86efac"/><stop offset="1" stop-color="#15803d"/></linearGradient></defs>' +
      '<ellipse cx="110" cy="274" rx="98" ry="10" fill="url(#saSh)"/>' +
      '<path d="M34 160C34 60 186 60 186 160" stroke="#8b5a2b" stroke-width="9" fill="none"/><path d="M34 160C34 64 186 64 186 160" stroke="#d4a373" stroke-width="3" fill="none" opacity=".6"/>' +
      egg(80, 150, -14, '#f9a8d4', '#be185d', '#fde047') + egg(140, 146, 12, '#93c5fd', '#1d4ed8', '#fff') + egg(110, 136, 0, '#fde68a', '#d97706', '#be123c') +
      '<path d="M26 160C40 170 180 170 194 160L180 262C150 274 70 274 40 262Z" fill="url(#saWv)" stroke="#5c3a10" stroke-width="1.4"/>' +
      '<g stroke="#5c3a10" stroke-width="1.2" opacity=".55" fill="none"><path d="M30 186Q110 200 190 186"/><path d="M33 210Q110 224 187 210"/><path d="M36 234Q110 248 184 234"/>' +
      '<path d="M60 168L62 268M85 170L86 272M110 171V273M135 170L134 272M160 168L158 268"/></g>' +
      '<path d="M22 160C30 146 40 158 46 146C50 158 60 148 64 160C70 148 80 158 86 146C92 158 100 148 106 160C112 146 122 158 128 146C134 158 142 148 148 160C154 146 164 158 170 146C176 158 186 148 198 160C170 172 50 172 22 160Z" fill="url(#saGr)"/>' +
      '<path d="M34 160C34 62 186 62 186 160" stroke="none" fill="none"/>' +
      '<g transform="translate(110 72)"><path d="M0 0C-16-16-34-8-22 6C-14 12-6 6 0 0Z" fill="#f472b6" stroke="#9d174d"/><path d="M0 0C16-16 34-8 22 6C14 12 6 6 0 0Z" fill="#f472b6" stroke="#9d174d"/><path d="M-3 2L-12 26L-4 22L0 28Z" fill="#db2777"/><path d="M3 2L12 26L4 22L0 28Z" fill="#db2777"/><circle r="5" fill="#ec4899" stroke="#9d174d"/></g>' +
      spark(26, 70, 8, '#fde68a', 0) + spark(194, 64, 9, '#fff', 1);
    return wrap('0 0 220 290', s, 220, 290);
  }

  /* ── Valentine: a glossy heart wrapped in a gold ribbon, little hearts rising ── */
  function heart() {
    var H = 'M0 34C-46 2-60-30-38-48C-22-60-6-52 0-40C6-52 22-60 38-48C60-30 46 2 0 34Z';
    var s = '<defs>' + SH +
      '<radialGradient id="saHt" cx=".35" cy=".25" r=".85"><stop offset="0" stop-color="#ffd1dc"/><stop offset=".2" stop-color="#fb7185"/><stop offset=".6" stop-color="#e11d48"/><stop offset="1" stop-color="#6b0f2a"/></radialGradient>' +
      '<linearGradient id="saGd" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".5" stop-color="#f5b70a"/><stop offset="1" stop-color="#92400e"/></linearGradient>' +
      '<clipPath id="saHc"><path d="' + H + '" transform="translate(110 168) scale(1.7)"/></clipPath></defs>' +
      '<ellipse cx="110" cy="272" rx="80" ry="9" fill="url(#saSh)"/>' +
      '<path d="' + H + '" transform="translate(110 168) scale(1.7)" fill="url(#saHt)" stroke="#881337" stroke-width=".8"/>' +
      '<g clip-path="url(#saHc)"><path d="M20 120L200 220" stroke="url(#saGd)" stroke-width="16"/><path d="M20 120L200 220" stroke="#fffbe6" stroke-width="2" opacity=".6" transform="translate(0 -5)"/></g>' +
      '<path d="M62 120C56 106 64 92 78 90" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".45" fill="none"/>' +
      '<g transform="translate(150 140)"><path d="M0 0C-20-22-44-10-28 8C-18 16-8 8 0 0Z" fill="url(#saGd)" stroke="#92400e"/><path d="M0 0C20-22 44-10 28 8C18 16 8 8 0 0Z" fill="url(#saGd)" stroke="#92400e"/>' +
      '<path d="M-3 3L-14 30L-5 26L0 33Z" fill="#d97706"/><path d="M3 3L14 30L5 26L0 33Z" fill="#d97706"/><circle r="6" fill="url(#saGd)" stroke="#92400e"/></g>';
    [[40, 90, .5, 0], [186, 70, .4, 1.2], [176, 214, .35, 2.1]].forEach(function (h) {
      s += '<g transform="translate(' + h[0] + ' ' + h[1] + ') scale(' + h[2] + ')"><g><animateTransform attributeName="transform" type="translate" values="0 0;0 -24;0 0" dur="3.4s" begin="-' + h[3] + 's" repeatCount="indefinite"/><path d="' + H + '" fill="#fb7185" opacity=".9"/></g></g>';
    });
    return wrap('0 0 220 290', s, 220, 290);
  }

  /* ── Eid: a glowing lantern hanging from a golden crescent, stars around ── */
  function lantern() {
    var s = '<defs>' + SH +
      '<linearGradient id="saMn" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient>' +
      '<radialGradient id="saGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff7cc"/><stop offset=".4" stop-color="#fcd34d" stop-opacity=".9"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="saGl" x1="0" x2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".5" stop-color="#fff7d6"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>' +
      '<ellipse cx="110" cy="276" rx="70" ry="8" fill="url(#saSh)"/>' +
      '<mask id="saMk"><rect width="220" height="290" fill="#fff"/><circle cx="92" cy="44" r="38" fill="#000"/></mask>' +
      '<circle cx="72" cy="58" r="44" fill="url(#saMn)" mask="url(#saMk)"/>' +
      '<path d="M150 30L153.5 40 164 40.5 156 47 158.8 57 150 51.4 141.2 57 144 47 136 40.5 146.5 40Z" fill="url(#saMn)"><animate attributeName="opacity" values=".6;1;.6" dur="2.4s" repeatCount="indefinite"/></path>' +
      '<path d="M92 96Q104 108 110 117" stroke="#b45309" stroke-width="2" fill="none" stroke-dasharray="4 3"/>' +
      '<circle cx="110" cy="200" r="70" fill="url(#saGlow)" opacity=".65"><animate attributeName="opacity" values=".45;.8;.45" dur="2.8s" repeatCount="indefinite"/></circle>' +
      '<circle cx="110" cy="124" r="7" fill="none" stroke="url(#saMn)" stroke-width="3"/>' +
      '<path d="M84 150C84 136 96 128 110 128C124 128 136 136 136 150Z" fill="url(#saMn)" stroke="#92400e"/>' +
      '<path d="M78 150H142L134 162H86Z" fill="#b45309"/>' +
      '<path d="M86 162H134L140 236H80Z" fill="url(#saGl)" stroke="#92400e" stroke-width="1.5"/>' +
      '<g stroke="#b45309" stroke-width="2.2" fill="none"><path d="M98 162L94 236M122 162L126 236M110 162V236"/><path d="M84 200H136"/></g>' +
      '<path d="M110 176C104 186 104 196 110 204C116 196 116 186 110 176Z" fill="#fff"><animate attributeName="opacity" values=".7;1;.7" dur="1.2s" repeatCount="indefinite"/></path>' +
      '<path d="M78 236H142L132 250H88Z" fill="url(#saMn)" stroke="#92400e"/><path d="M100 250L110 270L120 250Z" fill="#b45309"/>' +
      spark(36, 150, 8, '#fde68a', 0) + spark(186, 120, 9, '#fff', .9) + spark(180, 220, 7, '#fde68a', 1.6) + spark(40, 230, 6, '#fff', 2.1);
    return wrap('0 0 220 290', s, 220, 290);
  }

  /* ── Independence Day: the green-white-green flag waving on a silver pole ── */
  function flag() {
    var a = 'M44 40C80 26 110 54 146 40C170 31 186 34 204 40V140C186 134 170 131 146 140C110 154 80 126 44 140Z',
        b = 'M44 40C78 52 112 28 146 44C168 54 186 46 204 40V140C186 146 168 154 146 144C112 128 78 152 44 140Z';
    var s = '<defs>' + SH +
      '<linearGradient id="saPl" x1="0" x2="1"><stop offset="0" stop-color="#f3f4f6"/><stop offset=".5" stop-color="#9ca3af"/><stop offset="1" stop-color="#4b5563"/></linearGradient>' +
      '<linearGradient id="saFl" x1="0" x2="1"><stop offset="0" stop-color="#050505"/><stop offset=".27" stop-color="#050505"/><stop offset=".30" stop-color="#fff"/><stop offset=".34" stop-color="#b5121b"/><stop offset=".63" stop-color="#b5121b"/><stop offset=".67" stop-color="#fff"/><stop offset=".71" stop-color="#087a3e"/><stop offset="1" stop-color="#087a3e"/></linearGradient>' +
      '<linearGradient id="saFs" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".25" stop-color="#fff" stop-opacity=".18"/><stop offset=".5" stop-color="#000" stop-opacity=".16"/><stop offset=".75" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>' +
      '<radialGradient id="saBall" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#fbbf24"/><stop offset="1" stop-color="#92400e"/></radialGradient></defs>' +
      '<ellipse cx="44" cy="276" rx="44" ry="7" fill="url(#saSh)"/>' +
      '<rect x="38" y="26" width="10" height="244" rx="5" fill="url(#saPl)"/><circle cx="43" cy="22" r="10" fill="url(#saBall)"/>' +
      '<path d="M26 262H62L58 274H30Z" fill="#374151"/>' +
      '<path d="' + a + '" fill="url(#saFl)"><animate attributeName="d" values="' + a + ';' + b + ';' + a + '" dur="2.8s" repeatCount="indefinite"/></path>' +
      '<path d="' + a + '" fill="url(#saFs)"><animate attributeName="d" values="' + a + ';' + b + ';' + a + '" dur="2.8s" repeatCount="indefinite"/></path>' +
      '<g transform="translate(124 91)"><path d="M-8-30L0-38L8-30L13 0L0 31L-13 0Z" fill="#fff" stroke="#171717" stroke-width="2.2"/><path d="M0-34V27M-9-24L9 20M9-24L-9 20" stroke="#171717" stroke-width="2.3" stroke-linecap="round"/><path d="M-3-35L0-42L3-35" fill="#b5121b"/></g>' +
      spark(184, 200, 8, '#4ade80', 0) + spark(120, 214, 6, '#fff', 1);
    return wrap('0 0 220 290', s, 220, 290);
  }

  /* ── Card picture: Father Christmas with his gifts on a snowy night ── */
  function santaCard() {
    var snow = '';
    for (var i = 0; i < 34; i++) { var x = (i * 53) % 400, y = (i * 37) % 120, r = 1 + (i % 3) * .6; snow += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" opacity="' + (.45 + (i % 4) * .12) + '"><animate attributeName="cy" values="' + (y - 10) + ';' + (y + 14) + '" dur="' + (5 + i % 4) + 's" repeatCount="indefinite"/></circle>'; }
    function box(x, y, w, h, c1, c2, rib) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2" fill="' + c1 + '"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (h * .22) + '" fill="' + c2 + '"/>' +
        '<rect x="' + (x + w / 2 - 2.5) + '" y="' + y + '" width="5" height="' + h + '" fill="' + rib + '"/><path d="M' + (x + w / 2) + ' ' + y + 'c-9-9-15 1-4 3zM' + (x + w / 2) + ' ' + y + 'c9-9 15 1 4 3z" fill="' + rib + '"/>';
    }
    var s = '<defs><linearGradient id="scSky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0b1a3a"/><stop offset="1" stop-color="#23407a"/></linearGradient>' +
      '<radialGradient id="scMoon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbea"/><stop offset=".6" stop-color="#fde68a" stop-opacity=".5"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="scCoat" x1="0" x2="1"><stop offset="0" stop-color="#ef4444"/><stop offset=".55" stop-color="#c81e1e"/><stop offset="1" stop-color="#7f1010"/></linearGradient>' +
      '<radialGradient id="scFace" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffe2c4"/><stop offset="1" stop-color="#e8a77c"/></radialGradient>' +
      '<linearGradient id="scSack" x1="0" x2="1"><stop offset="0" stop-color="#a0703c"/><stop offset="1" stop-color="#5c3a17"/></linearGradient></defs>' +
      '<rect width="400" height="120" fill="url(#scSky)"/><circle cx="214" cy="26" r="34" fill="url(#scMoon)"/><circle cx="214" cy="26" r="12" fill="#fffbea"/>' +
      '<path d="M0 104C80 92 160 100 240 94C300 90 350 96 400 92V120H0Z" fill="#e8f1ff"/><path d="M0 110C90 102 200 112 400 104V120H0Z" fill="#fff"/>' +
      // the sack of gifts behind him
      '<path d="M352 104C334 104 330 70 346 58C352 50 368 50 374 58C390 70 386 104 368 104Z" fill="url(#scSack)"/><path d="M350 58C356 52 366 52 372 58" stroke="#3b2410" stroke-width="2.5" fill="none"/>' +
      box(348, 34, 16, 16, '#22c55e', '#16a34a', '#fde047') + box(362, 40, 14, 14, '#3b82f6', '#2563eb', '#f9a8d4') +
      // Father Christmas
      '<g transform="translate(296 10)">' +
      '<path d="M-14 90h12v8h-16zM6 90h12l4 8H6z" fill="#111827"/>' +
      '<path d="M-26 92C-30 60-24 40 0 40C24 40 30 60 26 92Z" fill="url(#scCoat)"/>' +
      '<rect x="-27" y="66" width="54" height="8" fill="#111827"/><rect x="-6" y="64.5" width="12" height="11" rx="2" fill="none" stroke="#fbbf24" stroke-width="2.4"/>' +
      '<path d="M-26 92H26" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M0 46V90" stroke="#fff" stroke-width="5"/>' +
      '<path d="M-22 48C-34 56-38 66-34 74" stroke="url(#scCoat)" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="-34" cy="76" r="6" fill="#111827"/>' +
      '<path d="M22 48C34 52 40 42 42 34" stroke="url(#scCoat)" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="43" cy="31" r="6" fill="#111827"/>' +
      '<circle cx="0" cy="26" r="14" fill="url(#scFace)"/>' +
      '<path d="M-17 26C-20 44-8 56 0 58C8 56 20 44 17 26C12 34 6 32 0 34C-6 32-12 34-17 26Z" fill="#f8fafc"/>' +
      '<path d="M-10 32C-6 28-2 30 0 32C2 30 6 28 10 32C6 36 2 34 0 33C-2 34-6 36-10 32Z" fill="#fff" stroke="#e5e7eb" stroke-width=".6"/>' +
      '<circle cx="-5" cy="23" r="1.7" fill="#1f2937"/><circle cx="5" cy="23" r="1.7" fill="#1f2937"/><circle cx="-9" cy="28" r="2.6" fill="#f87171" opacity=".55"/><circle cx="9" cy="28" r="2.6" fill="#f87171" opacity=".55"/><circle cx="0" cy="28" r="2.4" fill="#e8907a"/>' +
      '<path d="M-15 16C-14 2 4-6 22 4C28 8 30 14 30 18L24 16C20 8 6 6-2 12Z" fill="url(#scCoat)"/><path d="M-16 18C-10 12 10 12 16 18" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="29" cy="20" r="5" fill="#fff"/>' +
      '</g>' + snow;
    return wrap('0 0 400 120', s, 400, 120);
  }

  /* ── Card picture: New Year fireworks over the city and two glasses of champagne ── */
  function newYearCard() {
    function burst(cx, cy, r, c, dl) {
      var g = '<g opacity="0"><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.6;1" dur="3s" begin="-' + dl + 's" repeatCount="indefinite"/>';
      for (var k = 0; k < 14; k++) { var a = k / 14 * Math.PI * 2, x1 = cx + Math.cos(a) * r * .3, y1 = cy + Math.sin(a) * r * .3, x2 = cx + Math.cos(a) * r, y2 = cy + Math.sin(a) * r; g += '<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" stroke="' + c + '" stroke-width="1.8" stroke-linecap="round"/><circle cx="' + x2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="1.6" fill="' + c + '"/>'; }
      return g + '</g>';
    }
    var conf = '', cols = ['#fbbf24', '#f472b6', '#60a5fa', '#34d399', '#fff', '#a78bfa'];
    for (var i = 0; i < 26; i++) { var x = (i * 61) % 400, y = (i * 29) % 110; conf += '<rect x="' + x + '" y="' + y + '" width="4" height="7" rx="1" fill="' + cols[i % 6] + '" transform="rotate(' + (i * 37 % 180) + ' ' + x + ' ' + y + ')" opacity=".85"><animate attributeName="y" values="' + (y - 8) + ';' + (y + 12) + '" dur="' + (4 + i % 3) + 's" repeatCount="indefinite"/></rect>'; }
    function glass(tx, rot) {
      return '<g transform="translate(' + tx + ' 30) rotate(' + rot + ' 0 70)"><path d="M-14 0H14L10 34C8 42 4 46 0 46C-4 46-8 42-10 34Z" fill="url(#nyCh)" stroke="#fde68a" stroke-width="1.2"/>' +
        '<path d="M-12 10H12L10 34C8 41 4 44 0 44C-4 44-8 41-10 34Z" fill="#fbbf24" opacity=".85"/>' +
        '<circle cx="-3" cy="20" r="1.4" fill="#fff"><animate attributeName="cy" values="40;12" dur="1.6s" repeatCount="indefinite"/></circle><circle cx="4" cy="30" r="1.1" fill="#fff"><animate attributeName="cy" values="40;12" dur="2.1s" repeatCount="indefinite"/></circle>' +
        '<path d="M-1 46V68M-10 70H10" stroke="#fde68a" stroke-width="2.4" stroke-linecap="round"/><path d="M-9 4L-7 30" stroke="#fff" stroke-width="2" opacity=".5"/></g>';
    }
    var s = '<defs><linearGradient id="nySky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#140a33"/><stop offset="1" stop-color="#3b1d6e"/></linearGradient>' +
      '<linearGradient id="nyCh" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient></defs>' +
      '<rect width="400" height="120" fill="url(#nySky)"/>' +
      burst(240, 34, 26, '#fbbf24', 0) + burst(300, 22, 18, '#f472b6', 1) + burst(372, 40, 24, '#60a5fa', 2) + burst(196, 18, 14, '#34d399', 1.6) +
      '<path d="M170 120V96h14v-8h10v8h12V80h16v40zM228 120V90h20V72h12v48zM268 120V98h18v-12h10v34zM300 120V86h16v34zM320 120V94h22V82h12v38zM360 120V100h40v20z" fill="#0b0620" opacity=".9"/>' +
      '<g fill="#fde68a" opacity=".7"><rect x="188" y="100" width="3" height="3"/><rect x="232" y="96" width="3" height="3"/><rect x="252" y="80" width="3" height="3"/><rect x="304" y="92" width="3" height="3"/><rect x="326" y="100" width="3" height="3"/><rect x="346" y="88" width="3" height="3"/></g>' +
      glass(318, -14) + glass(350, 14) + '<path d="M334 30l-4-8M336 28l2-9M338 30l6-6" stroke="#fde68a" stroke-width="1.6" stroke-linecap="round"/>' + conf;
    return wrap('0 0 400 120', s, 400, 120);
  }

  var FIG = { newyear: bells, halloween: pumpkin, easter: basket, valentine: heart, eid: lantern, independence: flag };
  var CARD = { christmas: santaCard, newyear: newYearCard };
  var cache = {};
  window.SeasonArt = {
    fig: function (id) { var f = FIG[id]; if (!f) return ''; return cache['f' + id] || (cache['f' + id] = f()); },
    card: function (id) { var f = CARD[id]; if (!f) return ''; return cache['c' + id] || (cache['c' + id] = f()); },
    css: function (svg) { return svg ? 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")' : 'none'; }
  };
})();
