import type en from './en';

const messages: typeof en = {
  common: {
    title: 'Tomomo',
    year: '年',
    month: '月',
    day: '日',
    language: '语言',
    copy: '复制',
    copySuccess: '复制成功！',
    copyFailed: '复制失败。',
    width: {
      full: '全角',
      half: '半角'
    }
  },
  views: {
    home: {
      title: 'Tomomo - 免费在线工具',
      description: '免费在线工具：日本年号转换、平假名片假名转换、全角半角检查、二维码生成和文字转图片。'
    },
    calendar: {
      title: '日本年号转换',
      description: '日本年号（令和、平成、昭和、大正、明治）与公历日期互相转换，根据日期自动判断年号，并可查看各年号的开始日期。',
      japan: '日本年号',
      west: '公历年',
      era: {
        reiwa: '令和',
        heisei: '平成',
        showa: '昭和',
        taisho: '大正',
        meiji: '明治'
      },
      notes: {
        era: '年号',
        startingDate: '开始日期'
      }
    },
    hirakana: {
      title: '平假名片假名转换',
      description: '在线转换平假名和片假名、全角和半角字符，结果可以一键复制。',
      style: {
        hiragana: '平假名',
        katakana: '片假名'
      }
    },
    widthChecker: {
      title: '全角半角检查',
      description: '检查文本中的全角和半角字符，输入后立即高亮显示。'
    },
    qrcode: {
      title: '二维码生成器',
      description: '把任意文字或网址免费生成二维码，输入后在浏览器中立即生成。'
    },
    textImage: {
      title: '文字转图片',
      description: '把文字自动排版成图片，长文自动分页，可以选择背景色和尺寸，下载为 PNG 图片。',
      titlePlaceholder: '标题（可不填）',
      contentPlaceholder: '在这里输入正文，每次换行为一个段落',
      empty: '输入文字后，图片会自动生成在这里',
      count: '共 {{total}} 张图片',
      prev: '上一张',
      next: '下一张',
      download: '下载',
      downloadAll: '全部下载',
      failed: '图片生成失败。',
      background: '背景色',
      display: '显示',
      showCount: '全文字数',
      showReadingTime: '阅读时间',
      theme: {
        pink: '粉白',
        beige: '米黄',
        green: '浅绿',
        blue: '浅蓝',
        purple: '浅紫',
        dark: '深色',
        custom: '自定义'
      }
    }
  }
};

export default messages;
