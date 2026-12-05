import { useSelector } from 'react-redux';
import type { RootState } from '../store';
import { getImageUrl } from '../target_config';

export function ChannelDetailPage({ onBack }: { onBack: () => void }) {
  const ch = useSelector((s: RootState) => s.channels.selectedChannel);
  if (!ch) return <button onClick={onBack}>← Назад</button>;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '16px', fontFamily: 'system-ui', color: '#0f172a' }}>
      <button
        onClick={onBack}
        style={{
          padding: '8px 14px',
          borderRadius: '8px',
          border: '1px solid #cbd5e1',
          background: '#ffffff',
          color: '#0f172a',
          cursor: 'pointer',
          marginBottom: '16px',
        }}
      >
        ← Назад к списку
      </button>

      <div style={{ background: '#ffffff', borderRadius: '14px', padding: '16px', border: '1px solid #e2e8f0' }}>
        <img
          src={getImageUrl(ch.coverUrl)}
          alt={ch.name}
          style={{ width: '100%', maxHeight: '300px', objectFit: 'cover', borderRadius: '12px', marginBottom: '14px' }}
        />

        <h2 style={{ margin: '0 0 10px 0', fontSize: '24px', color: '#0f172a' }}>
          {ch.name}
        </h2>

        <p style={{ margin: '0 0 10px 0', color: '#334155' }}>
          <strong>Подписчиков:</strong> {ch.subscribersCount ?? 0} |{' '}
          <strong>Средний охват:</strong> {ch.averageReach ?? 0}
        </p>

        {ch.shortDescEn && (
          <p style={{ margin: '0 0 10px 0', color: '#334155' }}>
            <strong>Описание (EN):</strong> {ch.shortDescEn}
          </p>
        )}

        <p style={{ margin: 0, color: '#334155', lineHeight: 1.5 }}>
          <strong>Описание (RU):</strong> {ch.description || '—'}
        </p>
      </div>
    </div>
  );
}