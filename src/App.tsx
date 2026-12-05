import { useState } from 'react';
import { ChannelsListPage } from './pages/ChannelsListPage';
import { ChannelDetailPage } from './pages/ChannelDetailPage';

export default function App() {
  const [page, setPage] = useState<'list' | 'detail'>('list');

  return page === 'list' ? (
    <ChannelsListPage onOpenDetail={() => setPage('detail')} />
  ) : (
    <ChannelDetailPage onBack={() => setPage('list')} />
  );
}