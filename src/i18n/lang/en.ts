export default {
  common: {
    title: 'Tomomo',
    year: 'Year',
    month: 'Month',
    day: 'Day',
    language: 'Language',
    copy: 'Copy',
    copySuccess: 'Copy successfully!',
    copyFailed: 'Copy failed.',
    width: {
      full: 'Full-width',
      half: 'Half-width'
    }
  },
  views: {
    home: {
      title: 'Tomomo - Free Online Tools',
      description: 'Free online tools: Japanese calendar converter, hiragana and katakana conversion, character width checker, QR code generator and text to image.'
    },
    calendar: {
      title: 'Japanese Calendar Converter',
      description: 'Convert dates between the Japanese calendar (Reiwa, Heisei, Showa, Taisho, Meiji) and the Western calendar. The era is detected from the date.',
      japan: 'Japanese Calendar',
      west: 'Western Calendar',
      era: {
        reiwa: 'Reiwa',
        heisei: 'Heisei',
        showa: 'Showa',
        taisho: 'Taisho',
        meiji: 'Meiji'
      },
      notes: {
        era: 'Era',
        startingDate: 'Starting Date'
      }
    },
    hirakana: {
      title: 'Japanese Conversion',
      description: 'Convert between hiragana and katakana, and between full-width and half-width characters, right in your browser.',
      style: {
        hiragana: 'Hiragana',
        katakana: 'Katakana'
      }
    },
    widthChecker: {
      title: 'Character Width Checker',
      description: 'Check which characters in a text are full-width and which are half-width. The matching characters are highlighted as you type.'
    },
    qrcode: {
      title: 'QR Code Generator',
      description: 'Create a QR code from any text or URL for free. The code is generated in your browser while you type.'
    },
    textImage: {
      title: 'Text to Image',
      description: 'Turn text into neatly typeset images. Long articles are split into pages, with several background colors and sizes to download as PNG.',
      titlePlaceholder: 'Title (optional)',
      contentPlaceholder: 'Enter the article here. Each line becomes a paragraph',
      empty: 'Images appear here once you enter some text',
      count: 'Images: {{total}}.',
      prev: 'Previous',
      next: 'Next',
      download: 'Download',
      downloadAll: 'Download all',
      failed: 'Failed to generate images.',
      background: 'Background',
      display: 'Show',
      showCount: 'Word count',
      showReadingTime: 'Reading time',
      theme: {
        pink: 'Pink',
        beige: 'Beige',
        green: 'Green',
        blue: 'Blue',
        purple: 'Purple',
        dark: 'Dark',
        custom: 'Custom'
      }
    }
  }
};
