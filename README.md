# chibikko

「ちびっこ目線」：1歳2か月の子「はる」の目の高さ（68cm）で、いえ・まち・おみせを歩く、大人のための疑似体験アプリ。

遊び終えた大人が「大人から見て危険なこと」「子ども自身がこわいこと」「子どもにとって楽しいこと」を自分の言葉で話せることをめざしています。

## つくり
- 組み立て作業なし。`index.html` をそのまま配信すれば動きます（`file://` では動きません。手元では `python3 -m http.server` など）
- 3D は three.js（`vendor/three.js`、使う部分だけ）。模様・モデル・音はすべてその場で作っています
- `src/home.js` `town.js` `mall.js` … 場所の形 ／ `*_events.js` … 出来事と文章 ／ `stage.js` … 進行、「気になる！」、ころぶ、ふり返り ／ `player.js` … 歩きと手、ゆれの上限

## 変えたときにやること
- 場所の形（`home.js` など）を変えたら：`node tools/bake.mjs home 640`（光の焼き直し。gcc が必要）
- 文章を変えたら：`python3 tools/fonts.py <@fontsource のあるフォルダ>`（使う字だけの書体を作り直し。`@fontsource/zen-maru-gothic` と `@fontsource/biz-udpgothic`）

## ライセンス表記
three.js（MIT、`vendor/three-LICENSE.txt`）、Zen Maru Gothic・BIZ UDPGothic（SIL OFL 1.1、`assets/licenses/`）
