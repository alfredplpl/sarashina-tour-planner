# Sarashina 旅プランナー

行き先、日数、人数、予算、旅の好みから、Sarashinaが日本語で日ごとの旅程を提案します。

Node.js 22以上で動きます。リポジトリ直下の `.env` に `SARASHINA_API_KEY` を設定し、次を実行してください。

```sh
npm start
```

[http://127.0.0.1:3000](http://127.0.0.1:3000) を開いて利用します。ポートを変える場合は `PORT=3001 npm start` のように指定できます。

APIキーはローカルのNode.jsサーバーで読み込み、ブラウザには配信しません。送信した旅行条件は、旅程の生成のためにSarashina APIへ送られます。旅程はAIによる提案です。最新の営業時間、空き状況、運行時刻は各公式サイトで確認してください。

背景写真は [Mount Fuji from Lake Shōji (2015-10-26)](https://commons.wikimedia.org/wiki/File:Mount_Fuji_from_Lake_Sh%C5%8Dji_(2015-10-26).jpg)（Alpsdake、[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)）を縮小・圧縮して使用しています。
