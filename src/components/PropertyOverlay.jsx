import NearbyExpand from "./Nearbyexpand";
import "./PropertyOverlay.css";

const LEGEND = [
  { label: "Available", color: "#22c55e" },
  { label: "Booked", color: "#f59e0b" },
  { label: "Sold", color: "#ef4444" },
  { label: "Hover", color: "blue" },
];

const MODES = ["day", "dusk", "night"];

export default function PropertyOverlay({
  exploreMode = false,
  onExplore, // () => void  — called when Explore clicked
  onBack, // () => void  — called when Back clicked
  mode = "day", // "day" | "dusk" | "night"
  onModeChange, // (mode: string) => void
}) {
  return (
    <>
      <div className="overlay">
        {/* ── Property card ── */}
        <div className="card">
          <div className="mode-bar">
            <h2 className="title">Skyline Residency</h2>
            <div className="">
              {MODES.map((m) => (
                <button
                  key={m}
                  className={`mode-btn${mode === m ? " active" : ""}`}
                  onClick={() => onModeChange?.(m)}
                >
                  {m == "day" && "☀️"}
                  {m == "dusk" && "🌤️"}
                  {m == "night" && "🌙"}
                </button>
              ))}
            </div>
          </div>
          <p className="description">
            Luxury 3BHK apartments with modern architecture, smart home
            features, and scenic city views.
          </p>

          <div className="location">📍 Whitefield, Bangalore</div>

          <div className="nearby">
            <p className="nearby-title">Nearby</p>
            <div className="tags">
              <span>ITPL Tech Park</span>
              <span>Forum Mall</span>
              <span>Columbia Asia Hospital</span>
            </div>
          </div>

          {/* Explore hint shown only in explore mode */}
          {exploreMode && (
            <>
              <div className="legend">
                {LEGEND.map(({ label, color }) => (
                  <div key={label} className="legend-row">
                    <span
                      className="legend-dot"
                      style={{ background: color }}
                    />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
              <div className="explore-hint">
                Hover over units on the model to explore
              </div>
            </>
          )}

          {exploreMode ? (
            <button className="back-btn" onClick={onBack}>
              ← Back
            </button>
          ) : (
            <button className="explore-btn" onClick={onExplore}>
              Explore →
            </button>
          )}
        </div>
      </div>
      <NearbyExpand />
    </>
  );
}
