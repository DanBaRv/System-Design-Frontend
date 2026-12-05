import {
  env,
  AutoTokenizer,
  AutoProcessor,
  CLIPTextModelWithProjection,
  CLIPVisionModelWithProjection,
  RawImage,
} from '@huggingface/transformers';

env.allowLocalModels = false;
env.allowRemoteModels = true;

const MODEL_ID = 'Xenova/clip-vit-base-patch32';

class ClipService {
  static tokenizer: any = null;
  static processor: any = null;
  static textModel: any = null;
  static visionModel: any = null;

  static async init(progress_callback?: (data: any) => void) {
    if (!this.tokenizer) {
      const opts = { device: 'wasm', dtype: 'q8' } as const;
      this.tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID, { progress_callback });
      this.processor = await AutoProcessor.from_pretrained(MODEL_ID, { progress_callback });
      this.textModel = await CLIPTextModelWithProjection.from_pretrained(MODEL_ID, { ...opts, progress_callback });
      this.visionModel = await CLIPVisionModelWithProjection.from_pretrained(MODEL_ID, { ...opts, progress_callback });
    }
  }
}

self.addEventListener('message', async (event) => {
  const { type, data } = event.data;

  try {
    if (type === 'search') {
      await ClipService.init((msg) => {
        if (msg.status === 'progress') {
          self.postMessage({ type: 'progress', data: msg.progress });
        }
      });

      const { file, missingItems } = data as {
        file: File;
        missingItems: Array<{ cacheKey: string; text: string }>;
      };

      // 1. Вычисляем текстовые эмбеддинги ТОЛЬКО для тех, которых ещё нет в кэше Redux
      const newTextEmbeddings: Record<string, number[]> = {};
      if (missingItems.length > 0) {
        const texts = missingItems.map((i) => i.text);
        const textInputs = await ClipService.tokenizer(texts, {
          padding: true,
          truncation: true,
        });
        const { text_embeds } = await ClipService.textModel(textInputs);
        const dim = text_embeds.dims[1]; // 512 для CLIP base

        for (let i = 0; i < missingItems.length; i++) {
          const slice = text_embeds.data.slice(i * dim, (i + 1) * dim);
          newTextEmbeddings[missingItems[i].cacheKey] = Array.from(slice);
        }
      }

      // 2. Вычисляем эмбеддинг загруженной картинки
      const url = URL.createObjectURL(file);
      const image = await RawImage.read(url);
      const imageInputs = await ClipService.processor(image);
      const { image_embeds } = await ClipService.visionModel(imageInputs);
      URL.revokeObjectURL(url);

      self.postMessage({
        type: 'search_result',
        data: {
          newTextEmbeddings,
          imageEmbedding: Array.from(image_embeds.data),
        },
      });
    }
  } catch (err: any) {
    self.postMessage({ type: 'error', data: err?.message || String(err) });
  }
});