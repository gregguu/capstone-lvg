/**
 * IMPORTANT DISCLOSURE:
 * 
 * Much of the code written here was heavily assisted by AI to parse and interpret the data,
 * alongside quickly working with the 3D rendering/physics tools with Three, Three/drei and three/fiber on React 19.
 * only 2 axis rotation are possible with an accelerometer:
 * - PITCH
 * - ROLL
 * 
 * YAW is only "guestimated" and id prone to drift and errors.
 * This mini-app was essentially developed as a little bonus for teh dashboard to make it more visual. 
 */

import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";


const width = 3;
const height = 2;
const depth = 2;

// updated hook for real-time updates
function useAccel() {
  const [accel, setAccel] = useState({ x: 0, y: 0, z: 1 });

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data?.type === "accel") {
        setAccel(event.data.payload);
      }
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  return accel;
}

function CubeV0({ x, y, z }: { x: number; y: number; z: number }) {
  // Convert accelerometer -> rotation 
  const pitch = Math.atan2(x, Math.sqrt(y * y + z * z));
  const roll = Math.atan2(y, Math.sqrt(x * x + z * z));
  return (
    <mesh rotation={[pitch, 0, -roll]}>
      {/* face size control */}
      <boxGeometry args={[width, height, depth]} />
      {/* Different colors per face (helps orientation) */}
      <meshStandardMaterial attach="material-0" color="#ef4444" /> {/* right */}
      <meshStandardMaterial attach="material-1" color="#22c55e" /> {/* left */}
      <meshStandardMaterial attach="material-2" color="#3b82f6" /> {/* top */}
      <meshStandardMaterial attach="material-3" color="#eab308" /> {/* bottom */}
      <meshStandardMaterial attach="material-4" color="#a855f7" /> {/* front */}
      <meshStandardMaterial attach="material-5" color="#06b6d4" /> {/* back */}
    </mesh>
  );
}

function CubeV1({ x, y, z }: { x: number; y: number; z: number }) {
  const mag = Math.sqrt(x * x + y * y + z * z) || 1;

  const nx = x / mag;
  const ny = y / mag;
  const nz = z / mag;
  // Convert accelerometer -> rotation
  const pitch = Math.atan2(nx, Math.sqrt(ny * ny + nz * nz));
  const roll = Math.atan2(ny, Math.sqrt(nx * nx + nz * nz));

  return (
    <mesh rotation={[
      pitch,
      0,
      roll
    ]}>
      {/* face size control */}
      <boxGeometry args={[width, height, depth]} />

      {/* Different colors per face (helps orientation) */}
      <meshStandardMaterial attach="material-0" color="#ef4444" /> {/* right */}
      <meshStandardMaterial attach="material-1" color="#22c55e" /> {/* left */}
      <meshStandardMaterial attach="material-2" color="#3b82f6" /> {/* top */}
      <meshStandardMaterial attach="material-3" color="#eab308" /> {/* bottom */}
      <meshStandardMaterial attach="material-4" color="#a855f7" /> {/* front */}
      <meshStandardMaterial attach="material-5" color="#06b6d4" /> {/* back */}
    </mesh>
  );
}

//updated implementation with fake Yaw computation
function CubeV2({ x, y, z }: { x: number; y: number; z: number }) {
  const yawRef = useRef(0);
  const prevRef = useRef({ x: 0, y: 0, z: 1 });
  const velRef = useRef(0);

  // Normalize
  const mag = Math.sqrt(x * x + y * y + z * z) || 1;
  const nx = x / mag;
  const ny = y / mag;
  const nz = z / mag;

  // Pitch & Roll (real)
  const pitch = Math.atan2(nx, Math.sqrt(ny * ny + nz * nz));
  const roll = Math.atan2(ny, Math.sqrt(nx * nx + nz * nz));

  // --- FAKE YAW LOGIC ---
  const prev = prevRef.current;

  // detect sideways motion (change in X/Y plane)
  const dx = nx - prev.x;
  const dy = ny - prev.y;

  // cross-like effect -> rotational direction
  const yawForce = dx * ny - dy * nx;

  // accumulate velocity
  velRef.current += yawForce * 2; // sensitivity

  // damping (prevents infinite spinning)
  velRef.current *= 0.9;

  // integrate into yaw
  yawRef.current += velRef.current;

  // store previous
  prevRef.current = { x: nx, y: ny, z: nz };

  return (
    <mesh rotation={[-pitch, yawRef.current, roll]}>
      <boxGeometry args={[width, height, depth]} />

      <meshStandardMaterial attach="material-0" color="#ef4444" />
      <meshStandardMaterial attach="material-1" color="#22c55e" />
      <meshStandardMaterial attach="material-2" color="#3b82f6" />
      <meshStandardMaterial attach="material-3" color="#eab308" />
      <meshStandardMaterial attach="material-4" color="#a855f7" />
      <meshStandardMaterial attach="material-5" color="#06b6d4" />
    </mesh>
  );
}

export default function App() {
  const { x, y, z } = useAccel();

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#111" }}>
      <Canvas camera={{ position: [0, 0, 5] }}>
        {/* Lighting */}
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 5, 5]} />

        {/* Cube */}
        <CubeV1 x={x} y={y} z={z} />

        {/* Debug controls (remove later if needed) */}
        {/* <OrbitControls /> */}
      </Canvas>
    </div>
  );
}