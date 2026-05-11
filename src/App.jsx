import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { KTX2Loader } from "three-stdlib";
import PropertyOverlay from "./components/PropertyOverlay";
import SelectedDoorPanel from "./components/Selecteddoorpanel";
import HoverTooltip from "./components/Hovertooltip";

/* ------------------ DATA ------------------ */
const DOOR_DATA = {
  door_101: { status: "available", floor: 1 },
  door_102: { status: "booked", floor: 1 },
  door_103: { status: "sold", floor: 1 },
  door_104: { status: "available", floor: 1 },

  door_201: { status: "available", floor: 2 },
  door_202: { status: "sold", floor: 2 },
  door_203: { status: "booked", floor: 2 },
  door_204: { status: "available", floor: 2 },

  door_301: { status: "available", floor: 3 },
  door_302: { status: "sold", floor: 3 },
  door_303: { status: "booked", floor: 3 },
  door_304: { status: "available", floor: 3 },
};

/* ------------------ STATUS COLORS ------------------ */
const STATUS_COLORS = {
  available: new THREE.Color("#22c55e"),
  booked: new THREE.Color("#f59e0b"),
  sold: new THREE.Color("#ef4444"),
};
const HOVER_COLOR = new THREE.Color("#60a5fa");
const HOVER_EMISSIVE = new THREE.Color("#1d4ed8");

/* ------------------ HELPERS ------------------ */
// Walk up the parent chain to find a node whose name is in DOOR_DATA
const findDoorName = (object) => {
  let current = object;
  while (current) {
    if (DOOR_DATA[current.name]) return current.name;
    current = current.parent;
  }
  return null;
};

/* ------------------ LIGHT MESH PATTERNS ------------------ */
const LIGHT_PATTERNS = [/^ol_\d+/, /^Outdoor_light\d*/, /^balcony_\d+/];

const getLightColor = (name) => {
  if (/^ol_/.test(name)) return "#ffffff"; // cool white
  if (/^Outdoor_light/.test(name)) return "#ffeebb"; // soft yellow
  if (/^balcony_/.test(name)) return "#ffccaa"; // warm orange
  return "#ffffff";
};

const isLightMesh = (name) => LIGHT_PATTERNS.some((p) => p.test(name));

/* ------------------ MODEL ------------------ */
function Model({
  onDoorHover,
  onDoorClick,
  mode,
  exploreMode,
  onDoorHoverPos,
}) {
  const { gl, camera } = useThree();

  const availableMeshes = useRef([]);

  const { scene } = useGLTF("/model.glb", true, true, (loader) => {
    const ktx2Loader = new KTX2Loader()
      .setTranscoderPath("/basis/")
      .detectSupport(gl);
    loader.setKTX2Loader(ktx2Loader);
  });

  const doorMeshes = useRef({});
  const lightMeshes = useRef([]);
  const lightEmissiveTarget = useRef(0);

  useEffect(() => {
    scene.position.set(0, 0, 0);
    scene.rotation.y = 4;
    scene.scale.set(0.5, 0.5, 0.5);

    scene.traverse((child) => {
      // if (child.isMesh || child.isObject3D) {
      //   console.log("NAME:", child.name, "TYPE:", child.type);
      // }

      // if (child.isObject3D) {
      //   console.log("LIGHT MESH:", child.name, child);
      // }

      // Match the door GROUP node (door_101 etc.)
      if (DOOR_DATA[child.name]) {
        const data = DOOR_DATA[child.name];
        const statusColor = STATUS_COLORS[data.status].clone();

        child.traverse((subChild) => {
          if (subChild.isMesh) {
            subChild.material = subChild.material.clone();
            subChild.material.color.set("#888888"); // start neutral
            subChild.material.emissive = new THREE.Color(0x000000);
            subChild.material.emissiveIntensity = 0;
          }
        });

        doorMeshes.current[child.name] = { group: child, statusColor };

        // 👇 collect meshes for available doors to animate
        if (data.status === "available") {
          child.traverse((subChild) => {
            if (subChild.isMesh) {
              availableMeshes.current.push(subChild);
            }
          });
        }
      }

      // --- LAMP / LIGHT MESHES ---
      if (child.isObject3D && isLightMesh(child.name)) {
        child.traverse((subChild) => {
          if (subChild.isMesh) {
            subChild.material = subChild.material.clone();
            if (!subChild.material.emissive) {
              subChild.material.emissive = new THREE.Color();
            }
            subChild.material.emissive.set("#fffaea"); // warm white glow
            subChild.material.emissiveIntensity = 0;
            lightMeshes.current.push(subChild); // 👈 push the MESH not the group
          }
        });
      }
    });
  }, [scene]);

  useEffect(() => {
    Object.entries(doorMeshes.current).forEach(
      ([name, { group, statusColor }]) => {
        group.traverse((child) => {
          if (child.isMesh) {
            child.material.color.copy(
              exploreMode ? statusColor : new THREE.Color("#888888")
            );
            if (!exploreMode) {
              child.material.emissive.set(0x000000);
              child.material.emissiveIntensity = 0;
            }
          }
        });
      }
    );
  }, [exploreMode]);

  /* ---- update emissive target when mode changes ---- */
  useEffect(() => {
    lightEmissiveTarget.current =
      mode === "night" ? 2.5 : mode === "dusk" ? 0.8 : 0.0;
  }, [mode]);

  /* ---- smoothly lerp emissive intensity every frame ---- */
  useFrame(({ clock }) => {
    lightMeshes.current.forEach((mesh) => {
      mesh.material.emissiveIntensity = THREE.MathUtils.lerp(
        mesh.material.emissiveIntensity,
        lightEmissiveTarget.current,
        0.05
      );
    });

    if (exploreMode) {
      // sin wave: oscillates between 0.0 and 0.45
      const pulse = (Math.sin(clock.getElapsedTime() * 2.5) * 0.5 + 0.5) * 0.45;
      availableMeshes.current.forEach((mesh) => {
        mesh.material.emissive.set("#22c55e"); // green glow
        mesh.material.emissiveIntensity = pulse;
      });
    } else {
      // kill pulse when not exploring
      availableMeshes.current.forEach((mesh) => {
        mesh.material.emissiveIntensity = THREE.MathUtils.lerp(
          mesh.material.emissiveIntensity,
          0,
          0.1
        );
      });
    }
  });

  // Apply a color to every mesh inside a door group
  const applyColorToGroup = (name, color, emissive, emissiveIntensity) => {
    const door = doorMeshes.current[name];
    if (!door) return;
    door.group.traverse((child) => {
      if (child.isMesh) {
        child.material.color.copy(color);
        child.material.emissive.copy(emissive);
        child.material.emissiveIntensity = emissiveIntensity;
      }
    });
  };

  const handlePointerOver = (e) => {
    if (!exploreMode) return;
    e.stopPropagation();
    const name = findDoorName(e.object);
    if (!name) return;

    // project the door group's world position to screen coords
    const door = doorMeshes.current[name];
    if (door) {
      const worldPos = new THREE.Vector3();
      door.group.getWorldPosition(worldPos); // get 3D center
      worldPos.project(camera); // NDC -1..1

      const canvas = gl.domElement;
      const x = (worldPos.x * 0.5 + 0.5) * canvas.clientWidth;
      const y = (-worldPos.y * 0.5 + 0.5) * canvas.clientHeight;

      onDoorHoverPos?.({ x, y }); // send to App
    }

    applyColorToGroup(name, HOVER_COLOR, HOVER_EMISSIVE, 0.3);
    onDoorHover?.(name);
    gl.domElement.style.cursor = "pointer";
  };

  const handlePointerOut = (e) => {
    if (!exploreMode) return;
    e.stopPropagation();
    const name = findDoorName(e.object);
    if (!name) return;

    onDoorHoverPos?.(null);

    const door = doorMeshes.current[name];
    if (!door) return;

    applyColorToGroup(name, door.statusColor, new THREE.Color(0x000000), 0);
    onDoorHover?.(null);
    gl.domElement.style.cursor = "default";
  };

  const handleClick = (e) => {
    if (!exploreMode) return;
    e.stopPropagation();
    const name = findDoorName(e.object);
    if (!name) return;
    onDoorClick?.({ name, ...DOOR_DATA[name] });
  };

  return (
    <primitive
      object={scene}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    />
  );
}

/* ------------------ SKY ------------------ */
function RealSky({ mode }) {
  const { scene } = useThree();
  const skyRef = useRef();
  const sun = new THREE.Vector3();

  const target = useRef({ elevation: 0, turbidity: 0, rayleigh: 0 });
  const current = useRef({ elevation: 0, turbidity: 0, rayleigh: 0 });

  useEffect(() => {
    const sky = new Sky();
    sky.scale.setScalar(450000);
    scene.add(sky);
    skyRef.current = sky;
    return () => scene.remove(sky);
  }, [scene]);

  useEffect(() => {
    if (mode === "day")
      target.current = { elevation: 5, turbidity: 6, rayleigh: 2.5 };
    if (mode === "dusk")
      target.current = { elevation: 3, turbidity: 10, rayleigh: 1.2 };
    if (mode === "night")
      target.current = { elevation: -5, turbidity: 2, rayleigh: 0.2 };
  }, [mode]);

  useFrame(() => {
    if (!skyRef.current) return;
    const u = skyRef.current.material.uniforms;

    current.current.elevation = THREE.MathUtils.lerp(
      current.current.elevation,
      target.current.elevation,
      0.02
    );
    current.current.turbidity = THREE.MathUtils.lerp(
      current.current.turbidity,
      target.current.turbidity,
      0.02
    );
    current.current.rayleigh = THREE.MathUtils.lerp(
      current.current.rayleigh,
      target.current.rayleigh,
      0.02
    );

    const phi = THREE.MathUtils.degToRad(90 - current.current.elevation);
    const theta = THREE.MathUtils.degToRad(180);
    sun.setFromSphericalCoords(1, phi, theta);

    u.sunPosition.value.copy(sun);
    u.turbidity.value = current.current.turbidity;
    u.rayleigh.value = current.current.rayleigh;
    u.mieCoefficient.value = 0.005;
    u.mieDirectionalG.value = 0.8;
  });

  return null;
}

/* ------------------ LIGHTS ------------------ */
function Lights({ mode }) {
  const light = useRef();

  useFrame(() => {
    if (!light.current) return;
    const target = mode === "night" ? 2.5 : mode === "dusk" ? 1.2 : 0.8;
    light.current.intensity = THREE.MathUtils.lerp(
      light.current.intensity,
      target,
      0.05
    );
  });

  return (
    <>
      <ambientLight intensity={mode === "night" ? 0.2 : 0.5} />
      <directionalLight
        ref={light}
        position={[100, 100, 20]}
        intensity={1}
        color={mode === "night" ? "#aaccff" : "#ffffff"}
      />
    </>
  );
}

/* ------------------ TOOLTIP ------------------ */
// function Tooltip({ door }) {
//   if (!door) return null;
//   const data = DOOR_DATA[door];
//   const color = { available: "#22c55e", booked: "#f59e0b", sold: "#ef4444" }[
//     data.status
//   ];

//   return (
//     <div
//       style={{
//         position: "absolute",
//         bottom: 30,
//         left: "50%",
//         transform: "translateX(-50%)",
//         background: "rgba(0,0,0,0.75)",
//         color: "#fff",
//         padding: "10px 20px",
//         borderRadius: 8,
//         fontSize: 14,
//         pointerEvents: "none",
//         zIndex: 20,
//         borderLeft: `4px solid ${color}`,
//       }}
//     >
//       <strong>{door.replace("_", " ").toUpperCase()}</strong>
//       &nbsp;·&nbsp;Floor {data.floor}&nbsp;·&nbsp;
//       <span style={{ color }}>{data.status.toUpperCase()}</span>
//     </div>
//   );
// }

/* ------------------ LEGEND ------------------ */
// function Legend() {
//   return (
//     <div
//       style={{
//         position: "absolute",
//         top: 60,
//         left: 20,
//         zIndex: 10,
//         background: "rgba(0,0,0,0.6)",
//         borderRadius: 8,
//         padding: "10px 14px",
//         color: "#fff",
//         fontSize: 13,
//         display: "flex",
//         flexDirection: "column",
//         gap: 6,
//       }}
//     >
//       {[
//         ["Available", "#22c55e"],
//         ["Booked", "#f59e0b"],
//         ["Sold", "#ef4444"],
//         ["Hover", "#60a5fa"],
//       ].map(([label, color]) => (
//         <div
//           key={label}
//           style={{ display: "flex", alignItems: "center", gap: 8 }}
//         >
//           <span
//             style={{
//               width: 14,
//               height: 14,
//               borderRadius: 3,
//               background: color,
//               display: "inline-block",
//             }}
//           />
//           {label}
//         </div>
//       ))}
//     </div>
//   );
// }

/* ------------------ APP ------------------ */
export default function App() {
  const [mode, setMode] = useState("day");
  const [hoveredDoor, setHoveredDoor] = useState(null);
  const [selectedDoor, setSelectedDoor] = useState(null);
  const [exploreMode, setExploreMode] = useState(false);
  const [hoveredScreenPos, setHoveredScreenPos] = useState(null);

  return (
    <>
      {/* Day/Dusk/Night buttons */}
      {/* {exploreMode && (
        <>
          <div
            style={{
              position: "absolute",
              top: 20,
              left: 20,
              zIndex: 10,
              display: "flex",
              gap: 8,
            }}
          >
            {["day", "dusk", "night"].map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{
                  padding: "6px 14px",
                  borderRadius: 6,
                  border: "none",
                  background: mode === m ? "#3b82f6" : "rgba(255,255,255,0.15)",
                  color: "#fff",
                  cursor: "pointer",
                  textTransform: "capitalize",
                }}
              >
                {m}
              </button>
            ))}
          </div>

          <Legend />
          <Tooltip door={hoveredDoor} />
        </>
      )} */}

      {/* Explore / Back button */}
      {/* {!exploreMode ? (
        <button
          onClick={() => setExploreMode(true)}
          style={{
            position: "absolute",
            bottom: 30,
            right: 20,
            zIndex: 10,
            padding: "10px 24px",
            borderRadius: 8,
            border: "none",
            background: "#3b82f6",
            color: "#fff",
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 2px 12px rgba(0,0,0,0.4)",
          }}
        >
          🔍 Explore
        </button>
      ) : (
        <button
          onClick={() => {
            setExploreMode(false);
            setHoveredDoor(null);
            setSelectedDoor(null);
            gl.domElement.style.cursor = "default";
          }}
          style={{
            position: "absolute",
            bottom: 30,
            right: 20,
            zIndex: 10,
            padding: "10px 24px",
            borderRadius: 8,
            border: "none",
            background: "#ef4444",
            color: "#fff",
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 2px 12px rgba(0,0,0,0.4)",
          }}
        >
          ← Back
        </button>
      )} */}

      {/* Selected door panel */}
      {/* {selectedDoor && (
        <div
          style={{
            position: "absolute",
            top: 20,
            right: 20,
            zIndex: 20,
            background: "rgba(0,0,0,0.85)",
            color: "#fff",
            padding: "16px 20px",
            borderRadius: 10,
            minWidth: 200,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>
            {selectedDoor.name.replace("_", " ").toUpperCase()}
          </div>
          <div style={{ marginBottom: 4 }}>Floor: {selectedDoor.floor}</div>
          <div>
            Status:{" "}
            <span
              style={{
                color: {
                  available: "#22c55e",
                  booked: "#f59e0b",
                  sold: "#ef4444",
                }[selectedDoor.status],
                fontWeight: 600,
              }}
            >
              {selectedDoor.status.toUpperCase()}
            </span>
          </div>
          <button
            onClick={() => setSelectedDoor(null)}
            style={{
              marginTop: 12,
              padding: "5px 12px",
              borderRadius: 4,
              border: "none",
              background: "#ef4444",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            Close
          </button>
        </div>
      )} */}

      <SelectedDoorPanel
        selectedDoor={selectedDoor}
        onClose={() => setSelectedDoor(null)}
      />

      <HoverTooltip
        hoveredDoor={hoveredDoor}
        doorData={DOOR_DATA}
        screenPos={hoveredScreenPos}
      />

      {/* 3D Canvas */}
      <Canvas
        camera={{ position: [10, 6, 10], fov: 60 }}
        style={{ width: "100vw", height: "100vh" }}
        dpr={Math.min(window.devicePixelRatio, 1.5)} // 👈 cap at 1.5x not 2x
        performance={{ min: 0.5 }}
        onCreated={({ scene }) => {
          scene.fog = new THREE.Fog("#a0c4ff", 20, 80);
        }}
      >
        <RealSky mode={mode} />
        <Lights mode={mode} />

        <Model
          onDoorHover={setHoveredDoor}
          onDoorClick={setSelectedDoor}
          mode={mode}
          exploreMode={exploreMode}
          onDoorHoverPos={setHoveredScreenPos}
        />

        <OrbitControls
          minDistance={5}
          maxDistance={14}
          maxPolarAngle={Math.PI / 2.1}
          enableDamping // 👈 smooth deceleration
          dampingFactor={0.05} // 👈 lower = more glide
          rotateSpeed={0.5}
          zoomSpeed={0.8}
          panSpeed={0.6}
          makeDefault
        />
      </Canvas>
      <PropertyOverlay
        exploreMode={exploreMode}
        onExplore={() => setExploreMode(true)}
        onBack={() => {
          setExploreMode(false);
          setHoveredDoor(null);
          setSelectedDoor(null);
        }}
        mode={mode}
        onModeChange={setMode}
      />
    </>
  );
}
