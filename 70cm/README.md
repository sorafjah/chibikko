# ちびっこ目線（chibikko）

歩きはじめの1歳半（目の高さ70cm）か、ひとりで動ける6〜7歳（108cm）の子どもになって、おうち・街・ショッピングモールを歩く、大人向けの3D体験アプリです。気になる物を見つけると、操作を振りほどいて勝手に歩き出します。出来事のあとに「子どもの感じ方」と「大人から見た危険」を並べてふり返ります。

- 動かし方：`index.html` を Web サーバーで開く（ビルド不要）。例 `python3 -m http.server`
- 操作：左のスティックで歩く、右をなぞって見る、「よぶ」「さわる」（光ると、のぼる・ひっぱる等に変わる）。パソコンは矢印キー、ドラッグ、スペース（よぶ）、E（さわる）、Shift（歩く）
- 調整する数字：`js/cfg.js` の `CFG`、年齢ごとの体は `AGE`。言葉と読みがな：`js/texts.js`

## 中身

| 場所 | 役目 |
| --- | --- |
| `js/main.js` | 画面の切りかえ、操作、毎回の描画、`window.__game`（テスト用） |
| `js/child.js` / `js/story.js` | 子どもの体（歩く・ころぶ）／心が動いてからふり返りまでの進行 |
| `js/home.js` `js/street.js` `js/mall.js` | 3つの場所と出来事（1歳半 6〜8個、6〜7歳 5〜7個） |
| `js/cloth.js` | ひっぱると ついてくる布、落ちてはねる物 |
| `bake/*.bin` | 先に計算した間接光。`build()` の形を変えたら `tools/bake.mjs` で作り直す |
| `tools/` | 光の計算、出来事の連続写真、自動プレイ、タッチの確認（playwright, three, three-mesh-bvh が要る） |

更新するときは `?v=` の日付を `index.html` と `js/*.js`、`js/cfg.js` の `VERSION` でそろえます。

## クレジット

- 3D表示：three.js（MIT License）
- 声：chibi-tts / chibi-yomi / chibi-runtime © 2026 Sakasegawa（simulacra-inc）Apache License 2.0、追加の声「おねえさん」。実在の人の声ではありません
- 人と柴犬のモデル：sorafjah/threejs、sorafjah/kossori-dog2
- もとにした資料へのリンクは、アプリの「？」の中にあります
