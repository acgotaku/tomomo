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
    calendar: {
      title: '和暦西暦変換',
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
      style: {
        hiragana: 'ひらがな',
        katakana: 'カタカナ'
      }
    },
    widthChecker: {
      title: '全角半角チェッカー'
    },
    qrcode: {
      title: 'QRコード作成'
    },
    textImage: {
      title: 'テキスト画像作成',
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
