import { useState } from 'react';

export default function TrackList({ tracks }) {
  const [filter, setFilter] = useState('all'); // 'all' | 'matched' | 'unmatched'

  const filtered = tracks.filter((t) => {
    if (filter === 'matched') return t.matched;
    if (filter === 'unmatched') return !t.matched;
    return true;
  });

  return (
    <div className="track-list-container">
      <div className="track-list-header">
        <h3>Tracks ({tracks.length})</h3>
        <div className="filter-tabs">
          {['all', 'matched', 'unmatched'].map((f) => (
            <button
              key={f}
              className={`filter-tab ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <ul className="track-list">
        {filtered.map((item, idx) => (
          <li key={idx} className={`track-item ${item.matched ? 'matched' : 'unmatched'}`}>
            <div className="track-index">{idx + 1}</div>

            <div className="track-spotify">
              <div className="track-name">{item.spotifyTrack.name}</div>
              <div className="track-meta">
                {item.spotifyTrack.artists?.join(', ')} — {item.spotifyTrack.album}
              </div>
            </div>

            <div className="track-arrow">{item.matched ? '→' : '✕'}</div>

            <div className="track-apple">
              {item.matched ? (
                <>
                  <div className="track-name">
                    <a href={item.appleTrack.url} target="_blank" rel="noopener noreferrer">
                      {item.appleTrack.name}
                    </a>
                  </div>
                  <div className="track-meta">
                    {item.appleTrack.artist} — {item.appleTrack.album}
                  </div>
                </>
              ) : (
                <span className="not-found">Not found on Apple Music</span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
