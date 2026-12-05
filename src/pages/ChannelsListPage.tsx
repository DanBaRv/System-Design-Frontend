import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState, AppDispatch } from '../store';
import {
  fetchChannels,
  setMinSubscribers,
  setSelectedChannel,
  setThreshold,
  setTopK,
  setAiLoading,
  setAiProgress,
  saveEmbeddingsResult,
  resetAiSearch,
  type ChannelDto,
} from '../store/channelsSlice';
import { cosineSimilarity } from '../modules/math';
import { API_URL, getImageUrl } from '../target_config';

export function ChannelsListPage({ onOpenDetail }: { onOpenDetail: () => void }) {
  const dispatch = useDispatch<AppDispatch>();
  const {
    channels,
    minSubscribers,
    textEmbeddings,
    imageEmbedding,
    threshold,
    topK,
    loading,
    aiLoading,
    aiProgress,
    error,
  } = useSelector((s: RootState) => s.channels);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    dispatch(fetchChannels());
  }, [dispatch]);

  useEffect(() => {
    workerRef.current = new Worker(new URL('../workers/clip.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current.onmessage = (e) => {
      const { type, data } = e.data;
      if (type === 'progress') dispatch(setAiProgress(Math.round(data)));
      if (type === 'search_result') dispatch(saveEmbeddingsResult(data));
      if (type === 'error') {
        alert('Ошибка CLIP: ' + data);
        dispatch(setAiLoading(false));
      }
    };
    return () => workerRef.current?.terminate();
  }, [dispatch]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreviewUrl(URL.createObjectURL(file));
    dispatch(setAiLoading(true));

    // Вычисляем текстовые эмбеддинги ТОЛЬКО для тех, которых ещё нет в кэше Redux
    const missingItems = channels
      .filter((ch) => ch.shortDescEn && !textEmbeddings[`${ch.id}:${ch.shortDescEn}`])
      .map((ch) => ({ cacheKey: `${ch.id}:${ch.shortDescEn}`, text: ch.shortDescEn! }));

    workerRef.current?.postMessage({
      type: 'search',
      data: { file, missingItems },
    });
  };

  // Считаем сходство и применяем threshold + TopK
  const displayedChannels = useMemo(() => {
    if (!imageEmbedding) {
      return channels.map((ch) => ({ channel: ch, score: null as number | null }));
    }

    return channels
      .map((ch) => {
        const vec = ch.shortDescEn ? textEmbeddings[`${ch.id}:${ch.shortDescEn}`] : undefined;
        const score = vec ? cosineSimilarity(imageEmbedding, vec) : 0;
        return { channel: ch, score };
      })
      .filter((item) => (item.score ?? 0) >= threshold)
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, topK);
  }, [channels, imageEmbedding, textEmbeddings, threshold, topK]);

  const openDetail = (ch: ChannelDto) => {
    dispatch(setSelectedChannel(ch));
    onOpenDetail();
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '16px', fontFamily: 'system-ui' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2 style={{ margin: 0 }}>Список услуг (Гость · Tauri + CLIP)</h2>
        <span style={{ fontSize: '12px', color: '#64748b' }}>API: {API_URL}</span>
      </div>

      {error && <div style={{ color: '#dc2626', marginBottom: '12px' }}>Ошибка: {error}</div>}

      {/* Фильтр по подписчикам */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="number"
          placeholder="Подписчиков от..."
          value={minSubscribers}
          onChange={(e) => dispatch(setMinSubscribers(e.target.value))}
          style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
        />
        <button onClick={() => dispatch(fetchChannels())} disabled={loading} style={btnBlue}>
          Применить / Обновить из БД
        </button>
      </div>

      {/* Панель AI-поиска по изображению (CLIP) */}
      <div style={{ padding: '12px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', marginBottom: '16px', display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageSelect} />

        {previewUrl && (
          <img src={previewUrl} alt="Запрос" style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '8px' }} />
        )}

        <button onClick={() => fileRef.current?.click()} disabled={aiLoading || channels.length === 0} style={btnBlue}>
          {aiLoading ? `CLIP (${aiProgress}%)...` : 'Поиск по фото (CLIP)'}
        </button>

        {imageEmbedding && (
          <button
            onClick={() => {
              setPreviewUrl(null);
              dispatch(resetAiSearch());
              if (fileRef.current) fileRef.current.value = '';
            }}
            style={btnGray}
          >
            Сбросить поиск
          </button>
        )}

        <label style={{ fontSize: '13px' }}>
          Порог ({threshold.toFixed(2)}):
          <input
            type="range"
            min={0.05}
            max={0.9}
            step={0.01}
            value={threshold}
            onChange={(e) => dispatch(setThreshold(Number(e.target.value)))}
            style={{ marginLeft: '6px' }}
          />
        </label>

        <label style={{ fontSize: '13px' }}>
          TopK:
          <input
            type="number"
            min={1}
            max={20}
            value={topK}
            onChange={(e) => dispatch(setTopK(Math.max(1, Number(e.target.value))))}
            style={{ width: '56px', marginLeft: '6px', padding: '4px' }}
          />
        </label>

        <span style={{ fontSize: '12px', color: '#475569' }}>
          В кэше Redux: {Object.keys(textEmbeddings).length} эмбеддингов
        </span>
      </div>

      {/* Сетка карточек */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '14px' }}>
        {displayedChannels.map(({ channel, score }) => (
          <div key={channel.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', background: '#fff', display: 'flex', flexDirection: 'column' }}>
            <img
              src={getImageUrl(channel.coverUrl)}
              alt={channel.name}
              style={{ width: '100%', height: '150px', objectFit: 'cover' }}
            />
            <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
              <strong>{channel.name}</strong>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                👥 {channel.subscribersCount ?? 0} · 📊 {channel.averageReach ?? 0}
              </div>
              {channel.shortDescEn && (
                <div style={{ fontSize: '12px', color: '#334155', fontStyle: 'italic' }}>
                  {channel.shortDescEn}
                </div>
              )}
              {score !== null && (
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#16a34a' }}>
                  Similarity: {(score * 100).toFixed(1)}% ({score.toFixed(3)})
                </div>
              )}
              <button onClick={() => openDetail(channel)} style={{ ...btnBlue, marginTop: 'auto' }}>
                Подробнее
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const btnBlue: React.CSSProperties = {
  padding: '8px 14px',
  background: '#2563eb',
  color: '#fff',
  border: 'none',
  borderRadius: '8px',
  cursor: 'pointer',
};

const btnGray: React.CSSProperties = {
  padding: '8px 14px',
  background: '#e2e8f0',
  color: '#0f172a',
  border: 'none',
  borderRadius: '8px',
  cursor: 'pointer',
};