Working note in Japanese. The English protocol and results are in fixtures/PROTOCOL.md.

# 外部描画ツールでの検算

| 組 | 描画ツール | A 誤合格 前→後 | B 対象外を拒否 前→後 | C 正解行が合格 前→後 | 対象内の図を拒否 前→後 | 拒否理由別の枚数 前→後 |
|---|---|---:|---:|---:|---:|---|
| dev | Chart.js | 0/467 → 0/467 | 2/2 → 2/2 | 5/32（15.6%） → 5/32（15.6%） | 5/6 → 5/6 | 枠4・目盛り不足1 → 枠4・目盛り不足1 |
| dev | Vega-Lite | 0/759 → 0/759 | 2/2 → 2/2 | 9/44（20.5%） → 15/44（34.1%） | 4/6 → 3/6 | 複数系列の疑い2・枠2 → 複数系列の疑い1・枠2 |
| dev | ECharts | 0/445 → 0/445 | 2/2 → 2/2 | 0/31（0.0%） → 5/31（16.1%） | 6/6 → 5/6 | 枠4・項目目盛り1・複数系列の疑い1 → 枠4・複数系列の疑い1 |
| dev | Plotly.js | 0/412 → 0/412 | 2/2 → 2/2 | 0/29（0.0%） → 0/29（0.0%） | 6/6 → 5/6 | 枠5・複数系列の疑い1 → 枠5 |
| dev | 合計 | 0/2083 → 0/2083 | 8/8 → 8/8 | 14/136（10.3%） → 25/136（18.4%） | 21/24 → 18/24 | 枠15・目盛り不足1・項目目盛り1・複数系列の疑い4 → 枠15・目盛り不足1・複数系列の疑い2 |
| held-out | Chart.js | 0/492 → 0/492 | 2/2 → 2/2 | 0/33（0.0%） → 0/33（0.0%） | 5/6 → 5/6 | 枠5 → 枠5 |
| held-out | Vega-Lite | 0/382 → 0/382 | 2/2 → 2/2 | 0/28（0.0%） → 3/28（10.7%） | 6/6 → 5/6 | 複数系列の疑い2・枠4 → 複数系列の疑い1・枠4 |
| held-out | ECharts | 0/491 → 0/491 | 2/2 → 2/2 | 0/33（0.0%） → 0/33（0.0%） | 6/6 → 6/6 | 枠5・複数系列の疑い1 → 枠5・複数系列の疑い1 |
| held-out | Plotly.js | 0/574 → 0/574 | 2/2 → 2/2 | 7/36（19.4%） → 7/36（19.4%） | 5/6 → 5/6 | 複数系列の疑い3・枠2 → 目盛り不足1・複数系列の疑い2・枠2 |
| held-out | 合計 | 0/1939 → 0/1939 | 8/8 → 8/8 | 7/130（5.4%） → 10/130（7.7%） | 22/24 → 21/24 | 枠16・複数系列の疑い6 → 枠16・複数系列の疑い4・目盛り不足1 |

A の分母は、軸の表示範囲の ±5%・±10% の値変更、名前の交換、値の10倍化、循環ずらしで実際に誤りになった組の数。横棒は上下両順で採点した。より小さい ±2%・±3% の変更を含めた最終版の誤合格は dev **0/2,771**、held-out **0/2,611**。C の分母は、図全体を拒否した場合の正解行も含む。道具別の拒否理由は集計ファイルに記録した。 [修正前](fixtures/external/before.json) · [修正後](fixtures/external/after.json)

## T4 の通し測定

held-out の対象内 **24/24枚**を DePlot で読み、数値行の誤り **57件**のうち、検算で **57件**の合格を止め、**0件**を見逃した。正解点のうち **6/130点（4.6%）**を確認できた。図全体を拒否したのは 21/24枚だった。数値行に項目名が現れなかった正解点は 8点、数値行に変換できなかった出力は 7行で、この2種類は誤った数値行の件数から除いた。誤りの判定は正規化した項目名と正解値の一致（丸め誤差 `1e-10` 以内）で行った。 [T4 集計](fixtures/external/deplot.end-to-end.json) · [出力表とモデル原文](fixtures/external/deplot.tables.json)

`google/deplot` のリビジョンは `6e76d62430da16986be3426bae32301fb9115397`。CPU FP32、2048パッチ、`use_cache=True`、最大512生成トークン、greedy decoding、指定文 `Generate underlying data table of the figure below:` を使用した。 [モデルカード](https://huggingface.co/google/deplot)

## 直した所と訳

- 等間隔の目盛りが軸の両端まであり、全区画の中央付近に OCR が読んだ項目名がそろえば、区画の中央を項目位置に使う。数値軸の校正には目盛りの位置を使う。
- 折れ線の点が中空の場合、左右で閉じていて縦横の大きさが近い小さな穴の中心を測る。長く分離した線は曖昧として扱う。
- 棒の輪郭から1画素以内に収まり、棒色と背景色の混合で説明できる縁の画素を、別系列の判定から除く。dev ではこの縁が別系列と判定されていた。
- 区画中央の検出だけを加えた案では、dev の正解行の合格は14/136のままだった。側面の OCR の切り出しも広げた次の案は、dev で26/136行を確認したが、既存1枚の数値軸の読みに失敗し、正解行の合格が154行中150行に減ったため取り下げた。切り出しの変更を戻した最終版は既存29枚で **154/154正解行**が合格し、対象外 **5/5枚**を拒否した。誤合格は **0/2,223**、±2%・±3%も含めると **0/2,915**。既存の14テストはすべて通った。

## まだ落ちる条件

- 薄い軸線や原点を通る軸では、左と下の境界を特定できず図全体を拒否することがある。
- 目盛りの数字が欠けるか OCR で崩れると、数字の点数や直線性を満たせず図全体を拒否することがある。
- 長い名前や数字に似た短い名前では、OCR の欠落や誤読で正解行を確認できないことがある。
- 棒が連結して見えると複数系列の可能性が残り、図全体を拒否することがある。
- 折れ線の端点や重なる線では、測る画素が見つからないか、複数の候補が残ることがある。

## 作品の説明に使える英語

- On 32 held-out charts rendered with Chart.js, Vega-Lite, ECharts, and Plotly.js, the final checker accepted 0 of 1,939 deliberately corrupted label–value pairs.
- On those same 32 held-out charts, the final checker refused 8 of 8 out-of-scope images and confirmed 10 of 130 correct rows in supported images.
- On 24 supported held-out charts read by DePlot, the final checker flagged 57 of 57 incorrect numeric rows and confirmed 6 of 130 ground-truth data points.

## 部品と許諾

| 部品・道具 | 版 | 許諾 | 用途 |
|---|---|---|---|
| Tesseract.js | 6.0.1 | Apache-2.0 | OCR |
| 同梱 Tesseract.js-core / Tesseract | 6.1.2 / 固定ソース `5a21eeb` | Apache-2.0 | LSTM/BMP コア |
| 同梱 Leptonica | 固定ソース `4af068b` | BSD-2-Clause | BMP 読み込み |
| 同梱 WASM ランタイム | Emscripten 3.1.69 | MIT（Emscripten の選択肢と musl）、Apache-2.0 with LLVM Exceptions（LLVM ランタイム） | OCR コア |
| 英語 OCR 学習データの npm パッケージ | 1.0.0 / 4.0.0_best_int | MIT（パッケージ） | OCR の採点 |
| pngjs / jpeg-js | 7.0.0 / 0.4.4 | MIT / BSD-3-Clause | 採点の画像デコード |
| TypeScript / tsx / Vitest Runner | 5.9.3 / 4.23.16 / 3.2.6 | Apache-2.0 / MIT / MIT | ビルドとテスト |
| Chart.js | 4.5.1 | MIT | 見本の描画 |
| Vega-Lite / Vega | 5.23.0 / 5.33.0 | BSD-3-Clause / BSD-3-Clause | 見本の描画 |
| Apache ECharts | 5.6.0 | Apache-2.0 | 見本の描画 |
| Plotly.js | 3.1.2 | MIT | 見本の描画 |
| Playwright Core / Chromium Headless Shell | 1.60.0 / 159.0.8154.6 | Apache-2.0 / BSD-3-Clause（Chromium 本体） | 画像出力とブラウザ検証 |
| Liberation Fonts | 2.1.5 | SIL OFL-1.1 | 描画時のシステムフォント |
| Google DePlot / Transformers | リビジョン `6e76d62` / 4.56.2 | Apache-2.0 / Apache-2.0 | 通し測定 |
| PyTorch CPU / Pillow / SentencePiece | 2.8.0+cpu / 11.3.0 / 0.2.1 | BSD-3-Clause / HPND / Apache-2.0 | 通し測定 |

同梱コードの許諾原文は [vendor/tesseract-core](vendor/tesseract-core/) にある。依存版は各 npm ロックファイルに記録した。

## 各段の状態と再現

- **T1 済み**。4道具で対象内48枚と対象外16枚。各道具・各組に縦棒2枚、横棒2枚、折れ線2枚、対象外2枚。描画前に連番の奇数を dev、偶数を held-out と決めた。正解は描画入力から作った。千区切り、パーセント表記、負の値、小数、長い名前、数字だけの名前、3〜14項目、二倍率、JPEG、値の札を含む。 [分割規則](fixtures/external/protocol.txt) · [正解データ](fixtures/external/truth.json)
- **T2 済み**。前便から OCR コアを復元し、`npm ci --ignore-scripts` の後に既存14テストの通過を確認した。初回は dev の描画確認でフォント欠落が見つかり中断し、同じ入力と分割で描き直した。元の芯で採点を固定した `before.json` の SHA-256 は `242efd437db7a289ae785053112e4964ab148e9fd60971078429d8bb7886e364`。
- **T3 済み**。dev の図別診断で改善し、各案を既存29枚と dev で採点した。held-out は最終版を固定して1回だけ採点し、道具別と全体の集計を記録した。 [dev 修正前](fixtures/external/before.dev-details.json) · [dev 修正後](fixtures/external/after.dev-details.json)
- **T4 済み**。最初の推論プロセスは4枚で終了コード143。保存済みの結果から再開し、上記 24/24枚を測定した。
- **T5 済み**。埋め込みの WASM と同一バイト列を別ファイルに出した。Node v26.13.0 と Chromium 159.0.8154.6 で、既存3枚と外部 dev 4枚の OCR の語・座標・信頼度と検算結果が一致した。初回の比較台本は Node 側だけで未定義のプロパティを除去して失敗したため、両側を同じ方法で比較するよう修正した。ブラウザは別ファイルの WASM を 1回取得した。 [一致確認の記録](fixtures/external/ocr-parity.json) · [Emscripten のロード仕様](https://emscripten.org/docs/api_reference/module.html#Module.locateFile)

描画の再現は `npm ci --prefix tools/external --ignore-scripts` の後に `node tools/external/generate.mjs`。システムフォントを用意し、使用した Chromium の実行ファイルは `FIXTURE_CHROMIUM` で指定する。dev の採点は `node --import tsx scripts/evaluate-external.ts --split dev --out dev.json`。

T4 は固定リビジョンのモデルをローカルに置く。`tools/deplot/requirements.txt` の環境で `python tools/deplot/read.py MODEL_DIR fixtures/external deplot.tables.json` を実行し、`node --import tsx scripts/end-to-end.ts fixtures/external deplot.tables.json --exact --aggregate --out deplot.end-to-end.json` で採点する。

T5 の確認は `npm run build` の後に `node --import tsx tools/external/verify-browser-ocr.mjs`。分割済みコアを別の場所から配信する場合は `createChartOcr` の `corePath` と `wasmPath` を指定できる。
