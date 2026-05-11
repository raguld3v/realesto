import { useState, useRef } from "react";
import "./NearbyExpand.css";

const NEARBY = [
  {
    name: "ITPL Tech Park",
    type: "Business Hub",
    dist: "0.4 km",
    walk: "5 min walk",
    desc: "Asia's largest tech park housing 80,000+ professionals across global MNCs.",
    color: "#3b82f6",
    icon: "🏢",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=400&q=80",
  },
  {
    name: "Forum Mall",
    type: "Retail & Dining",
    dist: "1.1 km",
    walk: "14 min walk",
    desc: "Premium shopping destination with 200+ brands, fine dining & entertainment.",
    color: "#f59e0b",
    icon: "🛍️",
    image:
      "https://images.unsplash.com/photo-1519567241046-7f570eee3ce6?w=400&q=80",
  },
  {
    name: "Apollo Hospital",
    type: "Healthcare",
    dist: "1.8 km",
    walk: "4 min drive",
    desc: "Multi-specialty hospital with 24/7 emergency, ICU & diagnostic services.",
    color: "#22c55e",
    icon: "🏥",
    image:
      "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&q=80",
  },
  {
    name: "Whitefield Metro",
    type: "Transit",
    dist: "2.3 km",
    walk: "6 min drive",
    desc: "Purple Line metro connecting to MG Road, Indiranagar & Central Bengaluru.",
    color: "#a855f7",
    icon: "🚇",
    image:
      "https://images.unsplash.com/photo-1581262208435-41726149a759?w=400&q=80",
  },
  {
    name: "Cubbon Park",
    type: "Green Space",
    dist: "3.0 km",
    walk: "8 min drive",
    desc: "300-acre lush park, perfect for morning jogs, cycling & weekend relaxation.",
    color: "#10b981",
    icon: "🌳",
    image:
      "https://images.unsplash.com/photo-1552083375-1447ce886485?w=400&q=80",
  },
];

export default function NearbyExpand() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const leaveTimer = useRef(null);

  const handleMouseEnter = () => {
    clearTimeout(leaveTimer.current);
    setOpen(true);
  };

  const handleMouseLeave = () => {
    leaveTimer.current = setTimeout(() => setOpen(false), 220);
  };

  const prev = () => setActive((a) => (a - 1 + NEARBY.length) % NEARBY.length);
  const next = () => setActive((a) => (a + 1) % NEARBY.length);

  const item = NEARBY[active];

  return (
    <div
      className="ne-root"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* ── Expanded panel ── */}
      <div className={`ne-panel${open ? " ne-panel--open" : ""}`}>
        {/* Image carousel */}
        <div className="ne-img-wrap">
          {NEARBY.map((n, i) => (
            <img
              key={n.name}
              src={n.image}
              alt={n.name}
              className={`ne-img${i === active ? " ne-img--active" : ""}`}
            />
          ))}

          {/* Gradient overlay on image */}
          <div className="ne-img-overlay" />

          {/* Nav arrows */}
          <button className="ne-arrow ne-arrow--left" onClick={prev}>
            ‹
          </button>
          <button className="ne-arrow ne-arrow--right" onClick={next}>
            ›
          </button>

          {/* Dot indicators */}
          <div className="ne-dots">
            {NEARBY.map((_, i) => (
              <button
                key={i}
                className={`ne-dot${i === active ? " ne-dot--active" : ""}`}
                onClick={() => setActive(i)}
              />
            ))}
          </div>

          {/* Distance badge */}
          <div className="ne-dist-badge" style={{ borderColor: item.color }}>
            <span style={{ color: item.color }}>{item.dist}</span>
            &nbsp;·&nbsp;{item.walk}
          </div>
        </div>

        {/* Content */}
        <div className="ne-content">
          <div className="ne-type-row">
            <span className="ne-icon">{item.icon}</span>
            <span className="ne-type" style={{ color: item.color }}>
              {item.type}
            </span>
          </div>
          <div className="ne-name">{item.name}</div>
          <p className="ne-desc">{item.desc}</p>

          {/* Thumb strip */}
          <div className="ne-thumbs">
            {NEARBY.map((n, i) => (
              <button
                key={n.name}
                className={`ne-thumb${i === active ? " ne-thumb--active" : ""}`}
                style={i === active ? { borderColor: item.color } : {}}
                onClick={() => setActive(i)}
                title={n.name}
              >
                <img src={n.image} alt={n.name} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Trigger button ── */}
      <button className={`ne-trigger${open ? " ne-trigger--open" : ""}`}>
        <span className="ne-trigger-icon">📍</span>
        <span>Nearby locations</span>
        <span className="ne-trigger-chevron">{open ? "▾" : "▴"}</span>
      </button>
    </div>
  );
}
