# ヒントページの作り直し

謎解きディナー『口にできない真実』のヒントページを、Canva「イオマンテ_ヒント」から作るための道具です。

- `kuchini-dekinai-shinjitsu/h1-a8c504/`：謎A〜H・シェフからの最終問題
- `kuchini-dekinai-shinjitsu/h2-1380a8/`：捜査の各項目

`index.html` はここから生成しています。ページを直すときは `index.html` を直接編集せず、以下の手順で作り直してください。

## 文言だけ直すとき

1. `content.py` の該当箇所を、Canva と同じ文言に直す。
2. `python3 build_pages.py` を実行する。

`content.py` には、次のものがまとまっています。

- ヒントの文言、図版の説明文（alt）
- タブの名前と、「〇〇を受け取りましたか？」の確認文

## Canva の図版も変わったとき

1. Canva「イオマンテ_ヒント」を PDF で書き出す（全ページ）。
2. 作業用フォルダ（リポジトリの外）へ図版を切り出す。
   ```
   python3 crop_figures.py hint.pdf <作業用フォルダ>
   ```
3. 作業用フォルダの図版をサイトへコピーし、HTML を作り直す。
   ```
   python3 build_pages.py <作業用フォルダ>
   ```

どの図をどのページのどの高さから切り出すかは、`crop_figures.py` の `SPEC` に書いてあります。Canva でページを足したり、並びや位置を変えたりした場合は、`SPEC` の数字も直してください。切り出した画像は、目で見て確かめてください。

## 決まりごと

- 表示の仕組みは、親フォルダの `hint.css` と `hint.js` が受け持っています。
- これらを直したら、`render.py` の `CSS_V` か `JS_V` の数字を1つ上げてください。上げないと、参加者のスマホに古いファイルが残ることがあります。
- 必要なもの：Python 3、Pillow、pdftoppm（poppler-utils）。

## ファイル

| ファイル | 役割 |
| --- | --- |
| `content.py` | ヒントの中身（文言・タブ分け・確認文） |
| `render.py` | HTML の組み立て |
| `build_pages.py` | 2ページを書き出す |
| `crop_figures.py` | PDF から図版を切り出す |
