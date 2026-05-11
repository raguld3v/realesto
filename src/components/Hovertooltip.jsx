import { useRef, useState, useEffect } from "react";
import "./Hovertooltip.css";

const STATUS_COLORS = {
  available: "#22c55e",
  booked: "#f59e0b",
  sold: "#ef4444",
};

const STATUS_LABELS = {
  available: "Available",
  booked: "Booked",
  sold: "Sold",
};

export default function HoverTooltip({ hoveredDoor, doorData, screenPos }) {
  const ref = useRef();
  const [pos, setPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!screenPos || !ref.current) return;
    const el = ref.current;
    const rect = el.getBoundingClientRect();
    const parent = el.offsetParent?.getBoundingClientRect() || {
      left: 0,
      top: 0,
    };

    let x = screenPos.x - parent.left - rect.width / 2;
    let y = screenPos.y - parent.top - rect.height - 14; // 14px above the point

    // clamp so it never goes off screen edges
    x = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8));
    y = Math.max(8, y);

    setPos({ x, y });
  }, [screenPos, hoveredDoor]);

  if (!hoveredDoor || !doorData || !screenPos) return null;

  const data = doorData[hoveredDoor];
  if (!data) return null;

  const color = STATUS_COLORS[data.status];
  const label = STATUS_LABELS[data.status];
  const unitName = hoveredDoor.replace("_", " ").toUpperCase();

  return (
    <div ref={ref} className="ht-card" style={{ left: pos.x, top: pos.y }}>
      <div className="ht-header">
        <span className="ht-name">{unitName}</span>
        <span className="ht-floor">Floor {data.floor}</span>
      </div>
      <div className="ht-status-row">
        <span className="ht-dot" style={{ background: color }} />
        <span className="ht-status" style={{ color }}>
          {label}
        </span>
      </div>
      {/* Arrow pointing down toward the door */}
      <div className="ht-arrow" />
    </div>
  );
}
