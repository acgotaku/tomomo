<template>
  <div :class="$style.textImage">
    <Header />
    <div :class="$style.textImageInner">
      <h2 :class="$style.title">{{ $t('views.textImage.title') }}</h2>
      <div :class="$style.container">
        <div :class="$style.origin">
          <TInput
            :class="$style.titleInput"
            :placeholder="$t('views.textImage.titlePlaceholder')"
            v-model="title"
          />
          <Textarea
            :rows="20"
            :placeholder="$t('views.textImage.contentPlaceholder')"
            v-model="content"
          ></Textarea>
          <div :class="$style.setting">
            <span :class="$style.label">
              {{ $t('views.textImage.background') }}
            </span>
            <button
              v-for="(item, name) in themes"
              :key="name"
              type="button"
              :class="{
                [$style.swatch]: true,
                [$style.active]: name === themeName
              }"
              :style="{
                backgroundColor: item.background,
                borderColor: item.titleBar
              }"
              :title="$t(`views.textImage.theme.${name}`)"
              :aria-label="$t(`views.textImage.theme.${name}`)"
              :aria-pressed="String(name === themeName)"
              @click="themeName = name"
            ></button>
            <label
              :class="{
                [$style.custom]: true,
                [$style.active]: themeName === 'custom'
              }"
            >
              <input
                type="color"
                :class="$style.color"
                v-model="customColor"
                @click="themeName = 'custom'"
              />
              {{ $t('views.textImage.theme.custom') }}
            </label>
          </div>
          <div :class="$style.setting">
            <span :class="$style.label">
              {{ $t('views.textImage.display') }}
            </span>
            <label :class="$style.checkbox">
              <input type="checkbox" v-model="showCount" />
              {{ $t('views.textImage.showCount') }}
            </label>
            <label :class="$style.checkbox">
              <input type="checkbox" v-model="showReadingTime" />
              {{ $t('views.textImage.showReadingTime') }}
            </label>
          </div>
          <div :class="$style.option">
            <Select :class="$style.select" v-model="height">
              <option
                v-for="size in sizeOptions"
                :key="size.value"
                :value="size.value"
              >
                {{ size.label }}
              </option>
            </Select>
            <Button @click="downloadAll" :disabled="!images.length || busy">
              {{ $t('views.textImage.downloadAll') }}
            </Button>
          </div>
        </div>
        <div :class="$style.result">
          <p v-if="!images.length" :class="$style.hint">
            {{ $t('views.textImage.empty') }}
          </p>
          <template v-else>
            <p :class="{ [$style.hint]: true, [$style.warning]: isOverLimit }">
              {{ $t('views.textImage.count', { count: images.length }) }}
              <template v-if="isOverLimit">
                {{ $t('views.textImage.overLimit', { limit: maxImages }) }}
              </template>
            </p>
            <div :class="$style.carousel">
              <div
                ref="track"
                :class="$style.track"
                tabindex="0"
                @scroll="onScroll"
              >
                <div
                  v-for="(image, index) in images"
                  :key="index"
                  :class="$style.slide"
                >
                  <img
                    :src="image"
                    :width="pageWidth"
                    :height="options.pageHeight"
                    :class="$style.image"
                    :alt="`${title} ${index + 1}`"
                  />
                </div>
              </div>
              <button
                type="button"
                :class="[$style.arrow, $style.prev]"
                :disabled="current === 0"
                :title="$t('views.textImage.prev')"
                :aria-label="$t('views.textImage.prev')"
                @click="goTo(current - 1)"
              ></button>
              <button
                type="button"
                :class="[$style.arrow, $style.next]"
                :disabled="current === images.length - 1"
                :title="$t('views.textImage.next')"
                :aria-label="$t('views.textImage.next')"
                @click="goTo(current + 1)"
              ></button>
              <div :class="$style.footer">
                <span :class="$style.counter" aria-live="polite">
                  {{ current + 1 }} / {{ images.length }}
                </span>
                <Button
                  mode="normal"
                  :disabled="busy"
                  @click="download(current)"
                >
                  {{ $t('views.textImage.download') }}
                </Button>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Vue, Watch } from 'vue-property-decorator';
import { ArticleOptions, PAGE_WIDTH, renderArticle } from '@/utils/article';
import { articleThemes, createTheme } from '@/utils/articleTheme';
import { downloadFile } from '@/utils/util';
import { OptionItem } from '@/components/select';
import Header from '@/layout/Header.vue';
import message from '@/components/message';

const RENDER_DELAY = 300;
// browsers drop downloads that are triggered too quickly
const DOWNLOAD_INTERVAL = 300;
// the carousel has settled when no scroll event fires for this long
const SCROLL_END_DELAY = 100;
// Xiaohongshu accepts at most 18 images per post
const MAX_IMAGES = 18;

@Component({
  components: {
    Header
  }
})
export default class TextImage extends Vue {
  title = '';

  content = '';

  height = '1440';

  themes = articleThemes;

  // a key of themes, or 'custom'
  themeName = 'pink';

  customColor = '#ffe4c4';

  showCount = true;

  showReadingTime = true;

  images: Array<string> = [];

  // the images are outdated or being downloaded
  busy = false;

  maxImages = MAX_IMAGES;

  pageWidth = PAGE_WIDTH;

  // index of the image shown in the carousel
  current = 0;

  timer = 0;

  scrollTimer = 0;

  renderId = 0;

  get isOverLimit(): boolean {
    return this.images.length > MAX_IMAGES;
  }

  get sizeOptions(): Array<OptionItem> {
    return [
      { value: '1440', label: `3:4 (${PAGE_WIDTH}×1440)` },
      { value: '1800', label: `3:5 (${PAGE_WIDTH}×1800)` }
    ];
  }

  get options(): ArticleOptions {
    return {
      pageHeight: Number(this.height),
      theme:
        this.themeName === 'custom'
          ? createTheme(this.customColor)
          : this.themes[this.themeName],
      showCount: this.showCount,
      showReadingTime: this.showReadingTime
    };
  }

  @Watch('title')
  @Watch('content')
  @Watch('options')
  onArticleChanged(): void {
    this.busy = true;
    this.renderId++;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(this.generateImages, RENDER_DELAY);
  }

  async generateImages(): Promise<void> {
    const id = this.renderId;
    try {
      const blobs = await renderArticle(
        { title: this.title, content: this.content },
        this.options
      );
      // the article was edited while rendering
      if (id !== this.renderId) {
        return;
      }
      this.revokeImages();
      this.images = blobs.map(blob => URL.createObjectURL(blob));
      this.current = Math.max(
        0,
        Math.min(this.current, this.images.length - 1)
      );
      this.busy = false;
    } catch (e) {
      if (id === this.renderId) {
        message.error(this.$t('views.textImage.failed') as string);
      }
    }
  }

  goTo(index: number): void {
    // update at once, so that quick clicks are not lost during the animation
    this.current = index;
    const track = this.$refs['track'] as HTMLElement;
    track.scrollLeft = index * track.clientWidth;
  }

  onScroll(): void {
    window.clearTimeout(this.scrollTimer);
    this.scrollTimer = window.setTimeout(() => {
      const track = this.$refs['track'] as HTMLElement | undefined;
      if (track) {
        this.current = Math.round(track.scrollLeft / track.clientWidth);
      }
    }, SCROLL_END_DELAY);
  }

  download(index: number): void {
    const name = this.title.trim().replace(/[\\/:*?"<>|]/g, '_') || 'image';
    const page = String(index + 1).padStart(2, '0');
    downloadFile(this.images[index], `${name}_${page}.png`);
  }

  async downloadAll(): Promise<void> {
    const id = this.renderId;
    this.busy = true;
    for (let i = 0; i < this.images.length; i++) {
      // stop when the article is edited halfway
      if (id !== this.renderId) {
        return;
      }
      this.download(i);
      await new Promise(resolve => setTimeout(resolve, DOWNLOAD_INTERVAL));
    }
    if (id === this.renderId) {
      this.busy = false;
    }
  }

  revokeImages(): void {
    this.images.forEach(image => URL.revokeObjectURL(image));
  }

  beforeDestroy(): void {
    window.clearTimeout(this.timer);
    window.clearTimeout(this.scrollTimer);
    this.renderId++;
    this.revokeImages();
  }
}
</script>

<style lang="postcss" module>
@import '@/styles/variables.css';

.textImage {
  display: block;

  &Inner {
    position: relative;
    margin: 0 auto;
    max-width: 960px;
  }

  .title {
    margin: 24px;
    text-align: center;
  }

  .container {
    display: flex;
    align-items: flex-start;
    padding: 0 16px 32px;
  }

  .origin {
    flex-shrink: 0;
    width: 400px;
    max-width: 100%;
    margin-right: 32px;
  }

  .titleInput {
    margin-bottom: 16px;

    input {
      text-align: left;
    }
  }

  .setting {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    margin-top: 16px;
  }

  .label {
    margin-right: 16px;
    color: var(--color-secondary);
  }

  .swatch {
    width: 28px;
    height: 28px;
    margin-right: 8px;
    border: 2px solid;
    border-radius: 50%;
    cursor: pointer;
  }

  .custom {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px 2px 4px;
    border-radius: 4px;
    cursor: pointer;
  }

  .active {
    box-shadow: 0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-primary);
  }

  .color {
    width: 28px;
    height: 24px;
    margin-right: 4px;
    cursor: pointer;
  }

  .checkbox {
    margin-right: 16px;
    cursor: pointer;
  }

  .option {
    display: flex;
    margin-top: 16px;
  }

  .select {
    width: 180px;
    margin-right: 16px;
  }

  .result {
    flex-grow: 1;
    min-width: 0;
  }

  .hint {
    margin-bottom: 16px;
    color: var(--color-tertiary);

    &.warning {
      color: var(--color-danger);
    }
  }

  .carousel {
    position: relative;
  }

  .track {
    display: flex;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    @media (prefers-reduced-motion: no-preference) {
      scroll-behavior: smooth;
    }
  }

  .slide {
    flex: 0 0 100%;
    display: flex;
    justify-content: center;
    scroll-snap-align: center;
    scroll-snap-stop: always;
  }

  .image {
    width: auto;
    max-width: 100%;
    height: auto;
    max-height: 600px;
    border: 1px solid var(--color-border);
  }

  .arrow {
    position: absolute;
    /* centered on the image, above the 48px high footer */
    top: calc(50% - 44px);
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    color: #fff;
    background-color: rgba(0, 0, 0, 0.45);
    cursor: pointer;

    &::before {
      content: '';
      width: 10px;
      height: 10px;
      border: solid currentColor;
      border-width: 2px 2px 0 0;
    }

    &:hover {
      background-color: rgba(0, 0, 0, 0.65);
    }

    &:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
  }

  .prev {
    left: 4px;

    &::before {
      transform: translateX(2px) rotate(-135deg);
    }
  }

  .next {
    right: 4px;

    &::before {
      transform: translateX(-2px) rotate(45deg);
    }
  }

  .footer {
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 16px;
  }

  .counter {
    min-width: 64px;
    margin-right: 16px;
    text-align: center;
    color: var(--color-secondary);
  }
}

@media screen and (max-width: $Mobile) {
  .textImage {
    .title {
      margin: 16px;
    }

    .container {
      padding: 8px 8px 32px;
      flex-direction: column;
      align-items: center;
    }

    .origin {
      margin: 0 0 24px;
    }

    .result {
      width: 100%;
      max-width: 560px;
    }

    /* next to the page number, the image is too narrow to be covered */
    .arrow {
      top: auto;
      bottom: -4px;
    }
  }
}
</style>
