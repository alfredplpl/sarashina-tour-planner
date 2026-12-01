# Sarashina 旅プランナー

行き先、日数、人数、予算、旅の好みから、Sarashinaが日本語で日ごとの旅程を提案します。

Node.js 22以上で動きます。リポジトリ直下の `.env` に `SARASHINA_API_KEY` を設定し、次を実行してください。

```sh
npm start
```

[http://127.0.0.1:3000](http://127.0.0.1:3000) を開いて利用します。ポートを変える場合は `PORT=3001 npm start` のように指定できます。

APIキーはローカルのNode.jsサーバーで読み込み、ブラウザには配信しません。送信した旅行条件は、旅程の生成のためにSarashina APIへ送られます。旅程はAIによる提案です。最新の営業時間、空き状況、運行時刻は各公式サイトで確認してください。

## Web検索を使う

まずSarashinaが行き先、選択した旅の好み、「その他の希望」から、Braveと日本語版Wikipedia向けの検索語を作ります。検索語を生成できない場合は、行き先などから作る定型の検索語を使います。Wikipediaの記事は地理・歴史・文化などの背景に使います。Wikipediaの検索にキーは不要です。

通常のWebページも検索するには、[Brave Search API](https://api-dashboard.search.brave.com/documentation/services/llm-context) のキーを発行し、`.env` に以下を追加してサーバーを再起動します。検索APIの利用料や上限はBraveの契約プランに従います。

```dotenv
BRAVE_SEARCH_API_KEY=発行したキー
```

Braveでは検索地域を日本、検索言語を日本語に指定します。自由記入欄の原文はSarashinaに送信し、そこから作った検索語を検索サービスに送信します。検索結果の抜粋はSarashinaに渡し、旅程の下に参照したページを表示します。検索結果が得られない場合も、Sarashinaで旅程を作成できます。

## プログラムの構成

```mermaid
flowchart TB
    A["ブラウザの入力画面<br/>行き先・日数・予算・旅の好み・その他の希望"]
    B["ローカルの Node.js サーバー<br/>入力を受け取り、内容をチェック"]
    C["① 検索語を作る<br/>Sarashina3 nano"]
    D["Brave Search<br/>日本の観光情報・公式ページを探す"]
    E["日本語版 Wikipedia<br/>地理・歴史・文化の記事を探す"]
    F["サーバーで検索結果をまとめる<br/>ページの抜粋と参照リンク"]
    G["② 日ごとの旅程を作る<br/>Sarashina3.2 mini thinking"]
    H["ブラウザに結果を表示<br/>日ごとの予定・概算予算・参照リンク"]

    A -->|"旅の条件を送信"| B
    B -->|"行き先・旅の好み・その他の希望"| C
    C -->|"Web検索向けの語句"| D
    C -->|"地域名や施設名"| E
    D --> F
    E --> F
    F -->|"検索結果と元の旅の条件"| G
    G --> H
```

背景写真は [Mount Fuji from Lake Shōji (2015-10-26)](https://commons.wikimedia.org/wiki/File:Mount_Fuji_from_Lake_Sh%C5%8Dji_(2015-10-26).jpg)（Alpsdake、[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)）を縮小・圧縮して使用しています。
