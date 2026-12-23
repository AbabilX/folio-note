import "./live-sync.css";

interface AgentChangeBannerProps {
  onReload: () => void;
  onKeepMine: () => void;
}

export function AgentChangeBanner({ onReload, onKeepMine }: AgentChangeBannerProps) {
  return (
    <div className="live-banner" role="status">
      <span className="live-banner-text">This page was changed somewhere else</span>
      <button type="button" className="live-banner-button" onClick={onReload}>
        Reload
      </button>
      <span className="live-banner-dot">·</span>
      <button type="button" className="live-banner-button" onClick={onKeepMine}>
        Keep mine
      </button>
    </div>
  );
}
