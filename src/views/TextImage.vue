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
            <div :class="$style.pages">
              <div
                v-for="(image, index) in images"
                :key="index"
                :class="$style.page"
              >
                <img
                  :src="image"
                  :class="$style.image"
                  :alt="`${title} ${index + 1}`"
                />
                <Button mode="normal" :disabled="busy" @click="download(index)">
                  {{ $t('views.textImage.download') }} {{ index + 1 }}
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
import { PAGE_WIDTH, renderArticle } from '@/utils/article';
import { downloadFile } from '@/utils/util';
import { OptionItem } from '@/components/select';
import Header from '@/layout/Header.vue';
import message from '@/components/message';

const RENDER_DELAY = 300;
// browsers drop downloads that are triggered too quickly
const DOWNLOAD_INTERVAL = 300;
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

  images: Array<string> = [];

  // the images are outdated or being downloaded
  busy = false;

  maxImages = MAX_IMAGES;

  timer = 0;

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

  @Watch('title')
  @Watch('content')
  @Watch('height')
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
        Number(this.height)
      );
      // the article was edited while rendering
      if (id !== this.renderId) {
        return;
      }
      this.revokeImages();
      this.images = blobs.map(blob => URL.createObjectURL(blob));
      this.busy = false;
    } catch (e) {
      if (id === this.renderId) {
        message.error(this.$t('views.textImage.failed') as string);
      }
    }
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

  .pages {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px 16px;
  }

  .page {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .image {
    width: 100%;
    margin-bottom: 8px;
    border: 1px solid var(--color-border);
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
  }
}
</style>
