import type en from './en';

const messages: typeof en = {
  common: {
    title: 'ともも',
    year: '年',
    month: '月',
    day: '日',
    language: '言語',
    copy: 'コピー',
    copySuccess: 'コピーしました！',
    copyFailed: 'コピー失敗。',
    width: {
      full: '全角',
      half: '半角'
    }
  },
  views: {
    home: {
      title: 'Tomomo - 無料オンラインツール',
      description: '和暦西暦変換、ひらがな・カタカナ変換、全角半角チェッカー、QRコード作成、テキスト画像作成が使える無料のオンラインツールです。'
    },
    calendar: {
      title: '和暦西暦変換',
      description: '令和・平成・昭和・大正・明治の和暦と西暦を相互に変換します。日付から元号を自動で判定し、元号の開始日も確認できます。',
      japan: '和暦',
      west: '西暦',
      era: {
        reiwa: '令和',
        heisei: '平成',
        showa: '昭和',
        taisho: '大正',
        meiji: '明治'
      },
      notes: {
        era: '元号',
        startingDate: '開始日'
      }
    },
    hirakana: {
      title: '文字を変換する',
      description: 'ひらがなとカタカナ、全角と半角をブラウザ上で相互に変換できる無料ツールです。変換結果はワンクリックでコピーできます。',
      style: {
        hiragana: 'ひらがな',
        katakana: 'カタカナ'
      }
    },
    widthChecker: {
      title: '全角半角チェッカー',
      description: '文章に含まれる全角文字と半角文字をチェックします。入力するとすぐに該当する文字がハイライト表示されます。'
    },
    qrcode: {
      title: 'QRコード作成',
      description: 'テキストやURLからQRコードを無料で作成できます。入力するとブラウザ上ですぐに生成されます。'
    },
    textImage: {
      title: 'テキスト画像作成',
      description: '文章を読みやすくレイアウトした画像に変換します。長い文章は自動でページ分割され、背景色とサイズを選んでPNGで保存できます。',
      titlePlaceholder: 'タイトル（任意）',
      contentPlaceholder: '本文を入力してください。改行ごとに段落になります',
      empty: 'テキストを入力すると、ここに画像が生成されます',
      count: '全 {{total}} 枚',
      prev: '前の画像',
      next: '次の画像',
      download: 'ダウンロード',
      downloadAll: 'すべてダウンロード',
      failed: '画像の生成に失敗しました。',
      background: '背景色',
      display: '表示',
      showCount: '文字数',
      showReadingTime: '読了時間',
      theme: {
        pink: 'ピンク',
        beige: 'ベージュ',
        green: 'グリーン',
        blue: 'ブルー',
        purple: 'パープル',
        dark: 'ダーク',
        custom: 'カスタム'
      }
    }
  }
};

export default messages;
