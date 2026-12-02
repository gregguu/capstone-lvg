// import { Canvas } from "@react-three/fiber";
// import { OrbitControls } from "@react-three/drei";

// function Cube({ x, y, z }: { x: number; y: number; z: number }) {
//     // Convert accelerometer -> rotation

//     const pitch = Math.atan2(x, Math.sqrt(y * y + z * z));
//     const roll = Math.atan2(y, Math.sqrt(x * x + z * z));

//     return (
//         <mesh rotation={[pitch, 0, -roll]}>
//             <boxGeometry args={[2, 1, 0.3]} />
//             <meshStandardMaterial color="#6266f1" />
//         </mesh>
//     );
// }

// export default function Orientation3D({
//     x,
//     y,
//     z,
// }: {
//     x: number;
//     y: number;
//     z: number;
// }) {
//     return (
//         <Canvas style={{ width: "100%", height: 300 }}>
//             {/* Lighting */}
//             <ambientLight intensity={0.5} />
//             <directionalLight position={[5, 5, 5]} />

//             {/* Cube */}
//             <Cube x={x} y={y} z={z} />

//             {/* Optional controls for debugging */}
//             <OrbitControls />
//         </Canvas>
//     );
// }