import { useDispatch, useSelector } from 'react-redux';
import type { RootState, AppDispatch } from '../store';
import { deleteChannel } from '../slices/channelsSlice';
import { mediaUrl } from '../helpers/mediaUrl';

export function ChannelDetailPage({ onBack }: { onBack: () => void }) {
  const dispatch = useDispatch<AppDispatch>();
  const { selectedChannel, loading } = useSelector((s: RootState) => s.channels);
  const { isAuthenticated } = useSelector((s: RootState) => s.auth);

  if (!selectedChannel) {
    return (
      <div className="detail-page">
        <div className="detail-card">
          <p style={{ color: '#0f172a', margin: 0 }}>Канал не выбран.</p>
        </div>
      </div>
    );
  }

  const canDelete = isAuthenticated && selectedChannel.isMine === 1;

  const handleDelete = async () => {
    await dispatch(deleteChannel(selectedChannel.id));
    onBack();
  };

  return (
    <div className="detail-page">
      <div className="detail-card">
        {/* Секция 1: Видео */}
        <div className="detail-section">
          <div className="detail-label">Вертикальное видео-превью 9:16</div>
          <div className="detail-media-box">
            <video
              src={mediaUrl(selectedChannel.videoUrl, '/default_video.mp4')}
              poster={mediaUrl(selectedChannel.coverUrl, '/default_cover.jpg')}
              controls
              playsInline
              className="detail-video"
            />
          </div>
        </div>

        {/* Секция 2: Обложка */}
        <div className="detail-section">
          <div className="detail-label">Обложка канала</div>
          <div className="detail-media-box">
            <img
              src={mediaUrl(selectedChannel.coverUrl, '/default_cover.jpg')}
              alt={selectedChannel.name}
              className="detail-cover"
            />
          </div>
        </div>

        {/* Секция 3: Название */}
        <div className="detail-section">
          <div className="detail-label">Название канала</div>
          <div className="detail-field-box detail-title-row">
            <span>{selectedChannel.name}</span>
            {selectedChannel.topic && (
              <span className="detail-topic">{selectedChannel.topic}</span>
            )}
          </div>
        </div>

        {/* Секция 4: Статистика */}
        <div className="detail-section">
          <div className="detail-label">Показатели канала</div>
          <div className="detail-stats-grid">
            <div className="detail-field-box">
              <div className="detail-stat-label">👥 Подписчиков</div>
              <div className="detail-stat-num">{selectedChannel.subscribersCount ?? 0}</div>
            </div>
            <div className="detail-field-box">
              <div className="detail-stat-label">📊 Средний охват</div>
              <div className="detail-stat-num">{selectedChannel.averageReach ?? 0}</div>
            </div>
          </div>
        </div>

        {/* Секция 5: Описание */}
        <div className="detail-section">
          <div className="detail-label">Описание</div>
          <div className="detail-field-box detail-desc">
            {selectedChannel.description || 'Описание отсутствует'}
          </div>
        </div>

        {canDelete && (
          <button
            type="button"
            disabled={loading}
            onClick={handleDelete}
            className="detail-delete-btn"
          >
            Удалить канал
          </button>
        )}
      </div>
    </div>
  );
}