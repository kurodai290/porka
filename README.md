# POKER ONLINE

Firebase + HTML/CSS/JavaScript で動かすテキサスホールデムのスターター一式です。

## 含まれるもの
- メールアドレス登録・ログイン・ログアウト・パスワード再設定
- 初期10,000ゲームコイン
- 1日1回のデイリーボーナス（500コイン）
- 公開ルーム・プライベートルーム作成
- ルームコードで参加（最大9人）
- ランキング・対戦履歴表示用の画面
- Firebase Cloud Functions によるコイン付与・ルーム管理・アクション処理
- GitHub Pages向け静的フロントエンド

## 重要な注意
このZIPは**開発用スターター版**です。画面・認証・ルーム・コイン付与などの土台を含みますが、完成したポーカー製品ではありません。現状の対戦ロジックは簡易版で、完全なテキサスホールデムのベッティングラウンド、ハンド評価、サイドポット、ショーダウン精算、切断復帰、対戦履歴の確定記録などは未完成です。実際の公開・対外利用の前に、これらを実装・テストしてください。

このゲームは仮想コイン専用です。現金や景品との交換、現実のお金を賭ける機能はありません。

## 1. Firebaseプロジェクトを用意
1. Firebase Consoleで新しいプロジェクトを作成
2. Authentication → Sign-in method → Email/Password を有効化
3. Realtime Databaseを作成（リージョンは asia-southeast1 など任意）
4. プロジェクト設定 → マイアプリ → Webアプリを追加
5. 表示されたFirebase設定値を `app.js` の `firebaseConfig` に入力
6. `databaseURL` はRealtime Database画面に表示されるURLをそのまま設定

## 2. Firebase CLIとFunctions
Node.js 20以上をインストールし、ターミナルで次を実行。

```bash
npm install -g firebase-tools
firebase login
firebase use --add
cd functions
npm install
cd ..
firebase deploy --only database
firebase deploy --only functions
```

FunctionsのデプロイにはFirebaseプロジェクトのプラン・課金設定が必要になる場合があります。Firebase Consoleの案内を確認してください。

## 3. GitHub Pages
1. このフォルダの中身をGitHubリポジトリのルートにアップロード
2. GitHub → Settings → Pages
3. Deploy from a branch → main / root を選択
4. 公開されたURLを開く

## 4. 初回動作確認
1. サイトを開いて新規登録
2. ロビーで初期10,000コインを確認
3. デイリーボーナスを受け取る
4. 公開またはプライベートルームを作成
5. 別アカウントで同じルームに参加

## 5. セキュリティ
- `database.rules.json` はクライアントからの直接書き込みを禁止しています。
- 初回プロフィール作成とコイン付与はFunctions経由です。公開ランキング用の `publicProfiles` は読み取り専用です。
- ランキング表示は簡易取得です。公開プロフィール専用パスを分離する構成を推奨します。
- `app.js` の設定値を公開してもFirebase Web APIキー自体は秘密情報ではありませんが、必ずAuthentication制限・Database Rules・App Check等を設定してください。

## ファイル構成
```text
poker_online/
├── index.html
├── style.css
├── app.js
├── firebase.json
├── database.rules.json
├── README.md
└── functions/
    ├── package.json
    └── index.js
```
