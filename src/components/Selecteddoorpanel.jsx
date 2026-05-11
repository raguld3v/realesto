import { useState, useEffect, useRef, Suspense } from "react";
import { Canvas, useLoader, useThree, useFrame } from "@react-three/fiber";
import { TextureLoader, BackSide, MathUtils } from "three";
import "./SelectedDoorPanel.css";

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
const UNIT_DETAILS = {
  area: "1,240 sq ft",
  config: "2 BHK",
  price: "₹1.8 Cr",
  possession: "Dec 2025",
};

// ✅ Replace with your own equirectangular (2:1 ratio) panorama image URLs
const PANORAMA_IMAGES = [
  {
    label: "Living Room",
    url: "/public/livingRoom.avif",
  },
  {
    label: "Living Room 2",
    url: "/public/livingRoom2.avif",
  },
  {
    label: "Kitchen",
    url: "/public/hall.avif",
  },
  {
    label: "Balcony",
    url: "/public/balcony.avif",
  },
];

/* ─────────── Equirect sphere (inside R3F Canvas) ─────────── */
function PanoSphere({ url }) {
  const texture = useLoader(TextureLoader, url);
  return (
    <mesh>
      {/* Large sphere, camera sits inside it */}
      <sphereGeometry args={[10, 64, 32]} />
      {/* BackSide renders the texture on the inner surface */}
      <meshBasicMaterial map={texture} side={BackSide} />
    </mesh>
  );
}

/* ─────────── Drag-to-look camera rig ─────────── */
function DragControls() {
  const { camera, gl } = useThree();

  // spherical coords for camera look direction
  const state = useRef({
    isDragging: false,
    lastX: 0,
    lastY: 0,
    lon: 0, // horizontal angle °
    lat: 0, // vertical angle °
    lonTarget: 0,
    latTarget: 0,
    autoLon: 0, // slow auto-rotate accumulator
  });

  useEffect(() => {
    const el = gl.domElement;

    const onDown = (e) => {
      const s = state.current;
      s.isDragging = true;
      s.lastX = e.clientX ?? e.touches?.[0]?.clientX;
      s.lastY = e.clientY ?? e.touches?.[0]?.clientY;
    };

    const onMove = (e) => {
      const s = state.current;
      if (!s.isDragging) return;
      const x = e.clientX ?? e.touches?.[0]?.clientX;
      const y = e.clientY ?? e.touches?.[0]?.clientY;
      s.lonTarget -= (x - s.lastX) * 0.25;
      s.latTarget += (y - s.lastY) * 0.25;
      s.latTarget = Math.max(-85, Math.min(85, s.latTarget));
      s.lastX = x;
      s.lastY = y;
    };

    const onUp = () => {
      state.current.isDragging = false;
    };

    el.addEventListener("mousedown", onDown);
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseup", onUp);
    el.addEventListener("mouseleave", onUp);
    el.addEventListener("touchstart", onDown, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: true });
    el.addEventListener("touchend", onUp);

    return () => {
      el.removeEventListener("mousedown", onDown);
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseup", onUp);
      el.removeEventListener("mouseleave", onUp);
      el.removeEventListener("touchstart", onDown);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const s = state.current;

    // Slow auto-rotate when not dragging
    // if (!s.isDragging) s.lonTarget += delta * 8;

    // Smooth lerp
    s.lon = MathUtils.lerp(s.lon, s.lonTarget, 0.08);
    s.lat = MathUtils.lerp(s.lat, s.latTarget, 0.08);

    // Convert lon/lat → look-at point on the sphere
    const phi = MathUtils.degToRad(90 - s.lat);
    const theta = MathUtils.degToRad(s.lon);

    camera.target = camera.target ?? { x: 0, y: 0, z: 0 };
    camera.lookAt(
      10 * Math.sin(phi) * Math.cos(theta),
      10 * Math.cos(phi),
      10 * Math.sin(phi) * Math.sin(theta)
    );
  });

  return null;
}

/* ─────────── R3F Panorama Viewer ─────────── */
function PanoViewer({ url }) {
  return (
    <Canvas
      camera={{ fov: 80, near: 0.1, far: 100, position: [0, 0, 0.01] }}
      style={{ width: "100%", height: "100%", display: "block" }}
      gl={{ antialias: true }}
    >
      <Suspense fallback={null}>
        <PanoSphere url={url} />
      </Suspense>
      <DragControls />
    </Canvas>
  );
}

/* ─────────── Toast ─────────── */
function Toast({ show }) {
  return (
    <div className={`sdp-toast${show ? " sdp-toast--show" : ""}`}>
      <div className="sdp-toast-check">✓</div>
      <div>
        <div className="sdp-toast-title">Booking Received</div>
        <div className="sdp-toast-sub">We'll reach you soon</div>
      </div>
    </div>
  );
}

/* ─────────── Panorama Page ─────────── */
function PanoramaPage({ unitName, onBack }) {
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);

  const go = (i) => {
    setActive(i);
    setLoading(true);
  };
  const prev = () =>
    go((active - 1 + PANORAMA_IMAGES.length) % PANORAMA_IMAGES.length);
  const next = () => go((active + 1) % PANORAMA_IMAGES.length);
  const room = PANORAMA_IMAGES[active];

  // Preload texture to know when it's ready
  useEffect(() => {
    setLoading(true);
    const img = new Image();
    img.src = room.url;
    img.onload = () => setLoading(false);
    img.onerror = () => setLoading(false);
  }, [room.url]);

  return (
    <div className="sdp-pano-page">
      {/* Top bar */}
      <div className="sdp-pano-topbar">
        <button className="sdp-pano-back" onClick={onBack}>
          ← Back
        </button>
        <div className="sdp-pano-topbar-title">
          <span className="sdp-pano-globe">⊙</span>
          360° Interior · {unitName}
        </div>
        <div className="sdp-pano-counter">
          {active + 1} / {PANORAMA_IMAGES.length}
        </div>
      </div>

      {/* Viewer */}
      <div className="sdp-pano-viewer-wrap">
        {/* key forces Canvas remount (fresh DragControls state) on room change */}
        <PanoViewer key={room.url} url={room.url} />

        {/* Loading overlay */}
        {loading && (
          <div className="sdp-pano-loader">
            <div className="sdp-pano-loader-ring" />
            <span>Loading 360°</span>
          </div>
        )}

        {/* Room badge */}
        <div className="sdp-pano-room-badge">⬡ {room.label}</div>

        {/* Drag hint */}
        <div className="sdp-pano-drag-hint">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20" />
          </svg>
          Drag to look around
        </div>

        {/* Room nav arrows */}
        <button className="sdp-pano-nav sdp-pano-nav--l" onClick={prev}>
          ‹
        </button>
        <button className="sdp-pano-nav sdp-pano-nav--r" onClick={next}>
          ›
        </button>
      </div>

      {/* Thumbnail strip */}
      <div className="sdp-pano-strip">
        {PANORAMA_IMAGES.map((r, i) => (
          <button
            key={r.label}
            className={`sdp-pano-thumb${
              i === active ? " sdp-pano-thumb--active" : ""
            }`}
            onClick={() => go(i)}
          >
            <div className="sdp-pano-thumb-img-wrap">
              <img src={r.url} alt={r.label} />
              <div className="sdp-pano-thumb-360">360°</div>
            </div>
            <span>{r.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─────────── Booking Form ─────────── */
function BookingForm({ unitName, onCancel, onSuccess }) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    date: "",
  });
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onSuccess();
    }, 1400);
  };

  return (
    <div className="sdp-book-wrap">
      <div className="sdp-book-head">
        <div className="sdp-book-title">Book a Visit</div>
        <div className="sdp-book-unit">{unitName}</div>
      </div>
      <form className="sdp-book-form" onSubmit={handleSubmit}>
        <div className="sdp-field">
          <label>Full name</label>
          <input
            required
            placeholder="Arjun Sharma"
            value={form.name}
            onChange={set("name")}
          />
        </div>
        <div className="sdp-field">
          <label>Phone</label>
          <input
            required
            placeholder="+91 98765 43210"
            value={form.phone}
            onChange={set("phone")}
          />
        </div>
        <div className="sdp-field">
          <label>Email</label>
          <input
            required
            type="email"
            placeholder="arjun@email.com"
            value={form.email}
            onChange={set("email")}
          />
        </div>
        <div className="sdp-field">
          <label>Preferred visit date</label>
          <input
            required
            type="date"
            value={form.date}
            onChange={set("date")}
          />
        </div>
        <div className="sdp-book-actions">
          <button type="button" className="sdp-book-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="submit"
            className={`sdp-book-submit${
              loading ? " sdp-book-submit--loading" : ""
            }`}
            disabled={loading}
          >
            {loading ? <span className="sdp-spinner" /> : "Confirm booking"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ─────────── Main Panel ─────────── */
export default function SelectedDoorPanel({ selectedDoor, onClose }) {
  const [view, setView] = useState("detail");
  const [toast, setToast] = useState(false);

  useEffect(() => {
    setView("detail");
  }, [selectedDoor?.name]);

  if (!selectedDoor) return null;

  const color = STATUS_COLORS[selectedDoor.status];
  const label = STATUS_LABELS[selectedDoor.status];
  const unitName = selectedDoor.name.replace("_", " ").toUpperCase();

  const handleBookSuccess = () => {
    setView("detail");
    setToast(true);
    setTimeout(() => setToast(false), 3800);
  };

  if (view === "pano") {
    return (
      <div className="sdp-pano-fullscreen">
        <PanoramaPage unitName={unitName} onBack={() => setView("detail")} />
      </div>
    );
  }

  return (
    <>
      <Toast show={toast} />
      <div className="sdp-panel">
        <div className="sdp-header">
          <div className="sdp-floor-badge">Floor {selectedDoor.floor}</div>
          <button className="sdp-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {view === "detail" && (
          <>
            <div className="sdp-unit-name">{unitName}</div>
            <div className="sdp-status-row">
              <span className="sdp-dot" style={{ background: color }} />
              <span className="sdp-status-label" style={{ color }}>
                {label}
              </span>
            </div>
            <div className="sdp-specs">
              <div className="sdp-spec">
                <div className="sdp-spec-val">{UNIT_DETAILS.area}</div>
                <div className="sdp-spec-key">Carpet area</div>
              </div>
              <div className="sdp-spec">
                <div className="sdp-spec-val">{UNIT_DETAILS.config}</div>
                <div className="sdp-spec-key">Config</div>
              </div>
              <div className="sdp-spec">
                <div className="sdp-spec-val">{UNIT_DETAILS.price}</div>
                <div className="sdp-spec-key">Price</div>
              </div>
              <div className="sdp-spec">
                <div className="sdp-spec-val">{UNIT_DETAILS.possession}</div>
                <div className="sdp-spec-key">Possession</div>
              </div>
            </div>
            <div className="sdp-divider" />
            <div className="sdp-nearby-title">Description</div>
            <div className="sdp-tags">
              <p>
                A sun-drenched 2BHK with panoramic city views, open-plan living,
                and premium finishes throughout. North-facing balcony ideal for
                morning light. Secure basement parking and 24/7 concierge
                included.
              </p>
            </div>
            <div className="sdp-actions">
              <button className="sdp-btn-360" onClick={() => setView("pano")}>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20M2 12h20" />
                </svg>
                360° Interior
              </button>
              <button className="sdp-btn-book" onClick={() => setView("book")}>
                Book Now
              </button>
            </div>
          </>
        )}

        {view === "book" && (
          <BookingForm
            unitName={unitName}
            onCancel={() => setView("detail")}
            onSuccess={handleBookSuccess}
          />
        )}
      </div>
    </>
  );
}
