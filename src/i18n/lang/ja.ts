export default {
  common: {
    title: 'ともも',
    year: '年',
    month: '月',
    day: '日',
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
      title: '小紅書（RED）用テキスト画像作成',
      titlePlaceholder: 'タイトル（任意）',
      contentPlaceholder: '本文を入力してください。改行ごとに段落になります',
      empty: 'テキストを入力すると、ここに画像が生成されます',
      count: '全 {count} 枚',
      overLimit:
        '小紅書は1投稿につき最大 {limit} 枚です。分割して投稿してください。',
      download: 'ダウンロード',
      downloadAll: 'すべてダウンロード',
      failed: '画像の生成に失敗しました。'
    }
  }
};
