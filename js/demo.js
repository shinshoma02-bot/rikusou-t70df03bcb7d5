// デモモード(自動再生)。URL の hash に demo=1 を付けると(例: index.html#mode=tutorial&demo=1)、チュートリアルの積み込みを、ガイドが自動で一通りやって見せる。
// 目的: 宣伝用に、積み込みとフロアの動きを画面録画する(2026-11-28 UMI_REQUESTS R14。オーナー承認)。
// やること: 解説の吹き出し(チュートリアルのパネル)を隠し、画面のボタン類も隠す(UI非表示)。チュートリアルの各ステップの fix(ガイドが代わりにやる処理)を順に実行する。
// 終わったら数秒止めて、ページを読み込み直して、最初から繰り返す(繰り返し再生。オーナー指示)。
// 進行度・セーブは読み書きしない(チュートリアルは、もともと進行度を保存しない)。通常のチュートリアルには影響しない(demo=1 の時だけ動く)。
(function () {
  if (!/[#&]demo=1(?:&|$)/.test(location.hash)) return;
  window.DEMO = true;
  var T = window.TUTORIAL, PAUSE = 700, END_WAIT = 4000, TO = (location.hash.match(/[#&]demoTo=(\d+)/) || [])[1] || 36;   // 再生は、ステップ0〜35(1番〜3番の3台を積み、3番の上段フロアを上限まで上げてピンで固定するところまで。約1分50秒)。demoTo=数字 で変えられる
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  var css = document.createElement('style');
  css.textContent = 'body.demo #tutPanel, body.demo #tutRing { display: none !important; } body.demo .tutHi { outline: none !important; animation: none !important; }';
  document.head.appendChild(css);
  document.body.classList.add('demo');
  if (window.VOICE_GUIDE) window.VOICE_GUIDE.step = function () { };   // 解説の声は、デモ中は鳴らさない(効果音は鳴る)
  async function run() {
    if (!T) return;
    for (var i = 0; i < 300 && !T.plan(); i++) await sleep(200);   // 積める組み合わせが引けるまで待つ
    T.ctx.busy = true;                                              // チュートリアル本体の自動の進行(tick)を止める。進めるのは、このデモだけ
    var hb = document.getElementById('btnUiHide'); if (hb) hb.click();   // 画面のボタン・文字を隠す
    await sleep(1200);
    var n = T.steps.length, last = Math.min(n, +TO), k = 0;
    while (k < last) {
      T.go(k); k = T.step;                                          // 要らないステップ(skip)は、go が飛ばす
      if (k >= last) break;
      var s = T.steps[k], t0 = Date.now();
      if (!s.info && s.fix) { try { await s.fix(); } catch (e) { console.warn('demo fix', e); } }
      if (window.DEMO_LOG) console.log('[demo] step ' + k + ' ' + s.t + ' ' + (Date.now() - t0) + 'ms');
      await sleep(s.info ? 300 : PAUSE); k++;
    }
    await sleep(END_WAIT);
    location.reload();                                              // 最初から繰り返す
  }
  run();
})();
