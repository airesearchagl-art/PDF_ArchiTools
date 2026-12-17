# 仕様メモ — 建築図面OCR MVP（OCR-ARCH-01）

状態: **Draft**。Phase 1（ブラウザ MVP）の実装前に、独立レビューと Human 採用を通す前提のメモです。数値（閾値など）は Phase 0 の試験結果で決め直します。

## 1. 文字層の3段階判定（現行 `classify.ts` の拡張）

現行: 余白12.5%を除いた内側に文字が1字でもあれば `text-native` とし、そのページは OCR しない。

| 判定 | 条件（案） | 処理 |
|---|---|---|
| `no-text` | 内側に文字なし | 現行どおり OCR |
| `text-ok` | 文字層あり、部分OCRとの照合で一致率が閾値以上 | OCR しない（重複追加を防ぐ） |
| `text-suspect` | 文字層あり、一致率が閾値未満、または ToUnicode なし CID フォント等の兆候 | 印を付けて利用者に示す。再OCRは利用者が選んだときだけ。文字層は自動で置き換えない |

- 照合は、文字層の文字が集まる領域をいくつか選んで OCR し、正規化（NFKC の有無は評価で決める）した文字列で比べる。
- 図面管理（M7）側で使う場合は新しい Human Gate を通す。

## 2. 向き判定

- 0/90/180/270° でそれぞれ認識し、平均信頼度と認識文字数の高い向きを採る。傾き補正（±5°）はその後。
- 既存の `renderRegion(..., rotation)` を流用する。採用した向きは JSON の `rotation` に記録する。
- Tesseract.js の OSD（`worker.detect()`）は legacy core/lang が要るため、MVP では4方向比較を使う。

## 3. 領域 OCR

- 図名・縮尺・図番などは PSM 7（1行）で読む。表題欄の既存処理（PSM 6、300dpi）と同じ切り出し・座標の戻し方を使う。
- 解像度は固定せず、文字の高さが目安20〜40pxになる倍率にする。等倍と拡大の両方を Phase 0 で比べる。
- 利用者が矩形で選んだ範囲を再OCRできる（図面一覧の範囲指定 UI を流用）。

## 4. 座標つき JSON v0（別ファイル出力）

M7 の Portable Project JSON には入れず、`<元ファイル名>.ocr.json` として別に書き出す。下の値は形を示す例。

```jsonc
{
  "schema": "pdf-ocr-sidecar/v0",
  "source": { "fileName": "example.pdf", "sha256": "<原本のSHA-256>", "pageCount": 12 },
  "engine": { "name": "tesseract.js", "version": "7.0.0", "model": "tessdata_fast jpn+eng", "settings": { "psm": "7", "dpi": 300 } },
  "pages": [
    {
      "pdfPage": 3,
      "printedPage": "12",
      "textLayer": "text-suspect",
      "rotation": 90,
      "regions": [
        {
          "kind": "title",
          "bbox": [x0, y0, x1, y1],
          "readingOrder": 1,
          "text": "認識結果そのまま",
          "confidence": 0.82,
          "candidates": [ { "text": "補正候補", "source": "dictionary", "applied": false } ],
          "words": [ { "text": "…", "bbox": [x0, y0, x1, y1], "confidence": 0.79 } ]
        }
      ]
    }
  ]
}
```

- 座標は PDF 座標（pt、ページ左下原点、`/Rotate` 適用前）で持つ。
- `text` は認識結果そのもの。補正候補は `candidates` に分け、`applied` は常に `false` から始める（原文は書き換えない）。
- `kind` は `body` / `title` / `scale` / `sheet-number` / `dimension` / `note` / `table` / `unknown`。
- `printedPage`（誌面ページ）は分かるときだけ入れる。
- PDF_Books 側の `sha256`・`file_hash` と同じ計算方法にそろえる。

## 5. 低信頼度表示と前後比較

- 単語の信頼度で色分けする（閾値は Phase 0 で決める）。現行の画面はページ平均だけ。
- 透明文字を可視化して原図と重ねて見られるようにし、処理前後の比較を出す。

## 6. 原本保持の確認（試験 S3）

処理前後で、72dpi の全ページ画像一致、しおり件数、リンク・注釈・レイヤー・既存文字層・ページ設定が変わらないことを自動で確かめる。

## 7. 評価方法（Phase 0）

| 区分 | 内容 | 置き場所 |
|---|---|---|
| S1 記号・寸法 | φ ＠ ± ≒ ≦ ≧ ㎡ mm kN/㎡、t=1.6、D13@200、FL±0、GL-150、CH=2700、S=1/20、A-A' など。文字の大きさ・フォント・向き・線の重なりを変えて生成 | リポジトリ（合成） |
| S2 壊れた文字層 | ADV-37-01 型の誤った文字層、一部だけの文字層 | リポジトリ（既存 fixture を流用） |
| S3 保持確認 | しおり・リンク・注釈・レイヤー・回転・ベクター線を持つ PDF | リポジトリ（合成） |
| R1〜R3 | 図面ページ・本文（横書き・縦書き）・表 | PC 内のみ。対象は S.K. さんが指定 |

指標: 文字誤り率（領域・種類別）、図名・縮尺・図番と記号つき文字列の完全一致率、数字・記号の書き換え件数、検索ヒット率、向きの正答率、枠の一致（IoU 0.5 以上）、RTX 4090 と CPU での1ページあたり時間と VRAM、原本保持の確認。全エンジンに同じ入力画像を渡し、エンジン名・版・モデル・設定・入力の SHA-256 を結果と一緒に記録する。
