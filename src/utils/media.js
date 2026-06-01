const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export function mediaUrl(path, cacheKey) {
  if (!path) return null;
  let url = path;
  if (!path.startsWith('http://') && !path.startsWith('https://')) {
    url = `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
  }
  if (cacheKey != null) {
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}v=${cacheKey}`;
  }
  return url;
}

export function userInitials(fullName) {
  if (!fullName) return 'U';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return parts[0][0].toUpperCase();
}
