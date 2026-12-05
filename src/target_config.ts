export const SERVER_IP = '192.168.1.23';

export const API_URL = `http://${SERVER_IP}:3000`;
export const MINIO_URL = `http://${SERVER_IP}:9000/posttrace`;

export const getImageUrl = (coverUrl?: string | null): string => {
  if (!coverUrl) return '/default_cover.jpg';
  if (coverUrl.startsWith('http://localhost:9000/posttrace/')) {
    return `${MINIO_URL}/${coverUrl.replace('http://localhost:9000/posttrace/', '')}`;
  }
  if (coverUrl.startsWith('/')) return coverUrl;
  return `${MINIO_URL}/${coverUrl}`;
};