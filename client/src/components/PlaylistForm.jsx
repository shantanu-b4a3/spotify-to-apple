import { useState } from 'react';

const STOREFRONTS = [
  { code: 'us', label: '🇺🇸 United States' },
  { code: 'gb', label: '🇬🇧 United Kingdom' },
  { code: 'au', label: '🇦🇺 Australia' },
  { code: 'ca', label: '🇨🇦 Canada' },
  { code: 'de', label: '🇩🇪 Germany' },
  { code: 'fr', label: '🇫🇷 France' },
  { code: 'jp', label: '🇯🇵 Japan' },
];

export default function PlaylistForm({ onSubmit, loading }) {
  const [url, setUrl] = useState('');
  const [storefront, setStorefront] = useState('us');

  function handleSubmit(e) {
    e.preventDefault();
    if (url.trim()) onSubmit(url.trim(), storefront);
  }

  return (
    <form className="playlist-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="spotify-url">Spotify Playlist URL</label>
        <input
          id="spotify-url"
          type="url"
          placeholder="https://open.spotify.com/playlist/..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          disabled={loading}
        />
      </div>

      <div className="form-group">
        <label htmlFor="storefront">Apple Music Region</label>
        <select
          id="storefront"
          value={storefront}
          onChange={(e) => setStorefront(e.target.value)}
          disabled={loading}
        >
          {STOREFRONTS.map(({ code, label }) => (
            <option key={code} value={code}>{label}</option>
          ))}
        </select>
      </div>

      <button type="submit" disabled={loading || !url.trim()} className="btn-primary">
        {loading ? 'Converting…' : 'Convert to Apple Music'}
      </button>
    </form>
  );
}
