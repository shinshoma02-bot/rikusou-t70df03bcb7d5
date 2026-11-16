// トレーラーの色違い(2026-11-16。ユーザー指示)。semi-6 の青緑(ティール)の車体を、白+キャブに赤(朱色)のストライプに変える。
// 標準(メイン)は白。ゲームを開くたびに、重みつきでランダムに選ぶ(URL の #color=white / #color=teal で固定できる)。
// 素材の絵は増やさず、読み込み時に、ティールの画素だけを白に置き換える(明るさの陰影はそのまま残す)。
// 対象は semi-6 の車体の絵(assets/semi-6/ の tractor・frame・stage・parts)。タイヤ・窓・黒い部品は、ティールではないので変わらない。
// 使い方: main.js の loadImage が、読み込んだ絵を TRAILER_COLOR.apply(img, src) に通す。ティール(従来色)の時は、絵をそのまま返す。
(function () {
  var LIST = [
    { id: 'white', name: '白+赤ストライプ', w: 3 },   // 標準
    { id: 'teal', name: 'ティール(従来)', w: 1 }
  ];
  var PICK = (function () {
    var m = /[?&#]color=(\w+)/.exec(location.hash + location.search), want = m && m[1], i, tot = 0, r;
    for (i = 0; i < LIST.length; i++) if (LIST[i].id === want) return LIST[i];
    LIST.forEach(function (c) { tot += c.w; }); r = Math.random() * tot;
    for (i = 0; i < LIST.length; i++) { r -= LIST[i].w; if (r < 0) return LIST[i]; }
    return LIST[0];
  })();
  // キャブ側面のストライプ(朱色)の範囲(2026-11-16 ユーザー指示で細くした: 高さ 51px → 21px。ベルトラインのすぐ下)(ステージ座標。tractor.png / tractor_clear.png 共通。ドアの下の面。ベルトラインの下から、ドアの下端の少し上まで)
  var STRIPE = { x0: 100, x1: 366, y0: 396, y1: 416, color: [150, 26, 20] };   // 濃い朱色(2026-11-16: HP の帯とそろえた。その前は [196,48,34]、最初は青)   // 朱色のような濃い赤(2026-11-16 ユーザー指示。最初は青 [38,112,196])

  function targetPath(src) {
    if (PICK.id !== 'white' || window.TRAILER_ID === 'semi-6b') return false;
    if (!/assets\/semi-6\//.test(src) || /(wheel|\/ref\/|layout_map)/.test(src)) return false;
    return true;
  }
  function apply(img, src) {
    try {
      if (!img || !targetPath(src)) return img;
      var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!w || !h) return img;
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var g = cv.getContext('2d'); g.drawImage(img, 0, 0);
      var id = g.getImageData(0, 0, w, h), p = id.data, n = w * h, i, x, y, isTractor = /tractor/.test(src), changed = 0;
      var mask = isTractor ? new Uint8Array(n) : null;
      for (i = 0; i < n; i++) {
        var o = i * 4, a = p[o + 3];
        if (a === 0) continue;
        var r = p[o], gg = p[o + 1], b = p[o + 2];
        var m = gg > b ? gg : b, lo = gg > b ? b : gg;
        if (m <= r + 8 || m < 40) continue;                            // 緑〜シアン寄り(緑か青が最大)の画素だけ
        var d = m - r;
        if (lo - r < 0.28 * d || b - gg > 0.3 * d) continue;           // 黄緑寄り(ライトの緑・ステッカー)と、青寄り(青いもの)は変えない。ティール(青緑)だけ
        if (d < 0.3 * m) {                                             // 彩度が低い緑がかり(窓ガラスの映り込みなど)は、白にせず、色味だけ消して灰色にする(2026-11-16 ユーザー指示)
          p[o + 1] = r + (gg - r) * 0.15; p[o + 2] = r + (b - r) * 0.15; changed++; continue;
        }
        if (m <= r + 20) continue;
        var t = (m - 80) / 60; t = t < 0 ? 0 : t > 1 ? 1 : t; t = t * t * (3 - 2 * t);   // 暗いティール(窓・影)は暗いまま、明るいティール(塗装)は白へ
        var V = m / 255 + (Math.min(1, 0.55 + 0.55 * (m / 255)) - m / 255) * t;
        var S = (d / m) * 0.06, v = V * 255;
        p[o] = v * (1 - S); p[o + 1] = v; p[o + 2] = v;
        changed++;
        if (mask && m >= 120) mask[i] = 1;                              // ストライプは、明るい塗装の画素だけ(暗い窓ガラスは赤くしない)
      }
      if (mask) {                                                      // キャブの側面に青ストライプ(白くした画素のうち、帯の範囲だけ。窓・黒い部分・タイヤは対象外)
        var c = STRIPE.color, y1 = Math.min(STRIPE.y1, h - 1), x1 = Math.min(STRIPE.x1, w - 1);
        for (y = STRIPE.y0; y <= y1; y++) for (x = STRIPE.x0; x <= x1; x++) {
          i = y * w + x; if (!mask[i]) continue;
          var sh = p[i * 4 + 1] / 255;                                  // 白くした後の明るさ(陰影)を青に掛ける
          p[i * 4] = c[0] * sh; p[i * 4 + 1] = c[1] * sh; p[i * 4 + 2] = c[2] * sh;
        }
      }
      if (!changed) return img;
      g.putImageData(id, 0, 0);
      return cv;
    } catch (e) { return img; }                                        // 読めない時(別オリジン等)は、従来色のまま
  }
  // コードで描く部品(道板・蓋・網の板)のティール色 → 白系。白の時だけ置き換える(semi-6b は従来色のまま)
  var PAL = { '#9fe9dc': '#eef2f3', '#5fe3cd': '#ffffff', '#2cc9b0': '#dde2e4', '#138d7b': '#9aa3a7', '#1fae98': '#cfd5d7', '#7ff0dd': '#f6f8f9',
    '#1d9c88': '#c4cbce', '#0f5f53': '#7f8a8f', 'rgba(20,90,80,0.75)': 'rgba(70,80,85,0.7)', '#0d2b27': '#2c3438', 'rgba(95,227,205,0.35)': 'rgba(255,255,255,0.35)', '#8fe6d8': '#f0f4f5',
    '#2fb9a2': '#e9edee', '#23917f': '#b9c1c4' };   // 台車のタイヤの上のパネル(drawBogiePanel)
  var ON = PICK.id === 'white' && window.TRAILER_ID !== 'semi-6b';
  window.TC = function (c) { return ON && PAL[c] ? PAL[c] : c; };
  window.TRAILER_COLOR = { id: PICK.id, name: PICK.name, list: LIST, apply: apply };
})();
