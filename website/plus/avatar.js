/* Original layered character (2.5D), drawn to match the owner's reference photo.
   Each limb is its own group so CSS can animate it. No photo is stored in the app. */
window.D3AvatarSVG = function () {
  var G = function (id, a, b, c) { return '<linearGradient id="' + id + '" x1="0" x2="1" y1="0" y2=".25"><stop offset="0" stop-color="' + a + '"/><stop offset=".45" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></linearGradient>'; };
  var arm = function (side) {
    // upper sleeve, rolled cuff, forearm and hand; drawn for the viewer's left, mirrored for the right
    return '<path d="M66 150C50 154 43 172 41 196L38 238Q48 248 62 242L68 208L76 168Z" fill="url(#av-shirt)"/>' +
      '<g class="av-fore"><path d="M42 240Q51 245 59 242L58 274Q57 292 55 300L43 299Q40 276 42 240Z" fill="url(#av-skin)"/>' +
      '<path d="M43 297Q35 306 37 319Q39 329 45 326L46 317Q47 331 52 330Q57 329 55 317Q60 321 61 312Q62 303 55 298Z" fill="url(#av-skin)"/>' +
      (side === 'l' ? '<path d="M42 288Q49 293 56 289L56 296Q49 300 42 295Z" fill="url(#av-gold)"/><path d="M44 291h2m3 1h2m3-1h1" stroke="#fff3c4" stroke-width="1.5"/>' : '') +
      '</g><path d="M37 233Q49 243 63 237L62 248Q49 255 37 245Z" fill="#fbf8ef" stroke="#d9d2c0" stroke-width=".8"/>';
  };
  return '<svg class="av-svg" viewBox="0 0 200 470" role="img" aria-label="Your avatar"><defs>' +
    G('av-skin', '#a8663f', '#93532f', '#6e3a20') + G('av-shirt', '#ffffff', '#f4f0e4', '#cfc7b3') +
    G('av-veshti', '#fdfcf8', '#f1ede2', '#c9c2b0') + G('av-gold', '#fff0b0', '#d9a83c', '#96691c') +
    G('av-hair', '#33282a', '#171214', '#050405') +
    '<radialGradient id="av-face" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ad6b43"/><stop offset=".65" stop-color="#93532f"/><stop offset="1" stop-color="#6e3a20"/></radialGradient></defs>' +
    '<ellipse class="av-shadow" cx="100" cy="456" rx="56" ry="8" fill="#000" opacity=".28"/>' +
    '<g class="av-all">' +
    '<g class="av-leg av-legL"><path d="M76 400h16v40H77Z" fill="url(#av-skin)"/><path d="M70 438q12-6 22 0v8q-12 5-24 1q-3-6 2-9Z" fill="url(#av-skin)"/><path d="M66 446q14 5 27 0v6q-13 5-28 0Z" fill="#4a2c1a"/><path d="M73 440l7 7 8-8" stroke="#4a2c1a" stroke-width="3" fill="none"/></g>' +
    '<g class="av-leg av-legR"><path d="M108 400h16l-1 40h-15Z" fill="url(#av-skin)"/><path d="M108 438q12-6 22 0q5 3 2 9q-12 4-24-1Z" fill="url(#av-skin)"/><path d="M107 446q13 5 27 0l1 6q-15 5-28 0Z" fill="#4a2c1a"/><path d="M112 439l8 8 7-7" stroke="#4a2c1a" stroke-width="3" fill="none"/></g>' +
    '<g class="av-veshti"><path d="M66 262Q100 272 134 262L143 418Q100 430 57 418Z" fill="url(#av-veshti)"/>' +
    '<path d="M112 270Q108 340 118 423M78 290Q72 350 74 420" stroke="#cbc4b1" stroke-width="1.4" fill="none"/><path d="M121 271L129 422" stroke="url(#av-gold)" stroke-width="2.5"/></g>' +
    '<g class="av-body">' +
    '<path d="M89 118h22v30q-11 12-22 0Z" fill="url(#av-skin)"/>' +
    '<path d="M68 148Q84 139 89 138L100 154L111 138Q117 139 132 148Q140 158 136 190L131 228L135 272Q100 285 65 272L69 228L64 190Q60 158 68 148Z" fill="url(#av-shirt)"/>' +
    '<path d="M100 155V278" stroke="#d6cfbc" stroke-width="1.2"/>' +
    [170, 192, 214, 236, 258].map(function (y) { return '<circle cx="103" cy="' + y + '" r="1.7" fill="#b9b09a"/>'; }).join('') +
    '<path d="M112 178h17v20q-9 3-17 0Z" fill="none" stroke="#d6cfbc"/>' +
    '<path d="M89 136L100 154L90 165L80 143Z" fill="#fff" stroke="#d6cfbc"/><path d="M111 136L100 154L110 165L120 143Z" fill="#fbf8ef" stroke="#d6cfbc"/>' +
    '<g class="av-arm av-armL">' + arm('l') + '</g>' +
    '<g class="av-arm av-armR"><g transform="translate(200 0) scale(-1 1)">' + arm('r') + '</g></g>' +
    '<g class="av-head">' +
    '<path d="M68 76q-10-2-8 11t11 13ZM132 76q10-2 8 11t-11 13Z" fill="url(#av-skin)"/><circle cx="64" cy="96" r="1.9" fill="#ffe9a0"/><circle cx="136" cy="96" r="1.9" fill="#ffe9a0"/>' +
    '<path d="M68 72Q70 38 100 38Q130 38 132 72Q133 108 119 125Q110 136 100 136Q90 136 81 125Q67 108 68 72Z" fill="url(#av-face)"/>' +
    // beard
    '<path d="M69 86Q72 102 81 106Q88 103 100 104Q112 103 119 106Q128 102 131 86Q134 114 120 129Q111 140 100 140Q89 140 80 129Q66 114 69 86Z" fill="url(#av-hair)"/>' +
    // hair, swept up with short sides
    '<path d="M67 82Q60 50 73 36Q82 22 104 22Q126 20 134 38Q142 52 133 82Q131 62 126 56Q112 50 98 55Q84 60 76 56Q70 64 67 82Z" fill="url(#av-hair)"/>' +
    '<path d="M80 35Q98 25 124 32M84 44Q102 33 126 42" stroke="#4a3b3d" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M74 72q9-7 19-2M107 70q10-5 19 2" stroke="#171214" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
    '<g class="av-eyes"><ellipse cx="84" cy="80" rx="6.2" ry="4.3" fill="#fbf6ef"/><ellipse cx="116" cy="80" rx="6.2" ry="4.3" fill="#fbf6ef"/><circle cx="84.5" cy="80" r="3.4" fill="#2a150b"/><circle cx="115.5" cy="80" r="3.4" fill="#2a150b"/><circle cx="85.8" cy="78.8" r="1.1" fill="#fff"/><circle cx="116.8" cy="78.8" r="1.1" fill="#fff"/><path d="M77 78q7-6 14 0M109 78q7-6 14 0" stroke="#3a1e10" stroke-width="1.6" fill="none"/></g>' +
    '<path class="av-happyeyes" d="M78 81q6-7 12 0M110 81q6-7 12 0" stroke="#1c0e07" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M100 80q-2 12-6 17q6 5 12 0" stroke="#6e3a20" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
    '<path class="av-tilak" d="M100 52q4 5 0 11q-4-6 0-11Z" fill="#c8241c"/>' +
    '<path d="M83 104Q92 99 100 103Q108 99 117 104Q108 108 100 107Q92 108 83 104Z" fill="#0d0a0b"/>' +
    '<g class="av-smile"><path d="M87 109Q100 113 113 109Q109 121 100 121Q91 121 87 109Z" fill="#4a1712"/><path d="M89 110Q100 114 111 110L108 115Q100 117 92 115Z" fill="#fff"/></g>' +
    '<path class="av-calm" d="M90 112q10 6 20 0" stroke="#5c211a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '</g></g></g>' +
    '<g class="av-confetti">' + [[30, 60, '#e8c56c'], [55, 20, '#fff'], [160, 40, '#e8c56c'], [175, 110, '#d98a4a'], [22, 130, '#d98a4a'], [145, 12, '#fff']].map(function (p, i) { return '<path style="--i:' + i + '" d="M' + p[0] + ' ' + p[1] + 'l4 6-4 6-4-6Z" fill="' + p[2] + '"/>'; }).join('') + '</g></svg>';
};
