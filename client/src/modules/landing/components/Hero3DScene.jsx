/* eslint-disable react/no-unknown-property */
import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

function PosTerminalModel() {
  return (
    <group position={[0, 0.08, 0]} rotation={[0.08, -0.25, 0]}>
      {/* Base Stand */}
      <RoundedBox args={[0.9, 0.12, 0.7]} radius={0.04} position={[0, -0.62, 0]} castShadow>
        <meshStandardMaterial color="#29231F" roughness={0.35} metalness={0.4} />
      </RoundedBox>
      {/* Neck */}
      <mesh position={[0, -0.32, -0.15]} rotation={[0.22, 0, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 0.65, 24]} />
        <meshStandardMaterial color="#3A312B" roughness={0.3} metalness={0.5} />
      </mesh>
      {/* Screen Outer Chassis */}
      <RoundedBox args={[1.65, 1.05, 0.08]} radius={0.05} position={[0, 0.12, 0]} castShadow>
        <meshStandardMaterial color="#29231F" roughness={0.25} metalness={0.45} />
      </RoundedBox>
      {/* Glowing Forest Green Display */}
      <RoundedBox args={[1.5, 0.9, 0.02]} radius={0.03} position={[0, 0.12, 0.045]}>
        <meshStandardMaterial
          color="#243D32"
          emissive="#193126"
          emissiveIntensity={0.45}
          roughness={0.2}
        />
      </RoundedBox>
      {/* UI Tile Accents on Screen */}
      <RoundedBox args={[0.42, 0.28, 0.01]} radius={0.015} position={[-0.42, 0.28, 0.06]}>
        <meshStandardMaterial color="#F7F4ED" roughness={0.4} />
      </RoundedBox>
      <RoundedBox args={[0.42, 0.28, 0.01]} radius={0.015} position={[0.05, 0.28, 0.06]}>
        <meshStandardMaterial color="#DCE8DA" roughness={0.4} />
      </RoundedBox>
      <RoundedBox args={[0.35, 0.72, 0.01]} radius={0.015} position={[0.5, 0.12, 0.06]}>
        <meshStandardMaterial color="#C58B55" roughness={0.35} />
      </RoundedBox>
      <RoundedBox args={[0.88, 0.32, 0.01]} radius={0.015} position={[-0.18, -0.08, 0.06]}>
        <meshStandardMaterial color="#F1EDE4" roughness={0.4} />
      </RoundedBox>
    </group>
  );
}

function EspressoCupModel() {
  return (
    <group position={[-1.42, -0.42, 0.55]} rotation={[0.15, 0.4, -0.08]}>
      {/* Saucer */}
      <mesh position={[0, -0.18, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.28, 0.06, 32]} />
        <meshStandardMaterial color="#F7F4ED" roughness={0.25} metalness={0.05} />
      </mesh>
      {/* Cup Body */}
      <mesh position={[0, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.22, 0.38, 32]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.2} metalness={0.05} />
      </mesh>
      {/* Espresso Crema */}
      <mesh position={[0, 0.19, 0]}>
        <cylinderGeometry args={[0.27, 0.27, 0.02, 32]} />
        <meshStandardMaterial color="#795B46" roughness={0.35} />
      </mesh>
      {/* Handle */}
      <mesh position={[0.3, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.11, 0.032, 16, 28, Math.PI]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.2} />
      </mesh>
    </group>
  );
}

function QrStandModel() {
  return (
    <group position={[1.45, -0.35, 0.45]} rotation={[0.05, -0.45, 0.06]}>
      {/* Wooden Base */}
      <RoundedBox args={[0.52, 0.1, 0.32]} radius={0.03} position={[0, -0.25, 0]} castShadow>
        <meshStandardMaterial color="#795B46" roughness={0.6} />
      </RoundedBox>
      {/* Acrylic Stand */}
      <RoundedBox args={[0.44, 0.58, 0.04]} radius={0.02} position={[0, 0.06, 0]} castShadow>
        <meshStandardMaterial color="#F7F4ED" roughness={0.2} />
      </RoundedBox>
      {/* QR Pattern Accent */}
      <RoundedBox args={[0.28, 0.28, 0.01]} radius={0.01} position={[0, 0.09, 0.025]}>
        <meshStandardMaterial color="#243D32" roughness={0.4} />
      </RoundedBox>
    </group>
  );
}

function CoffeeBean({ position, rotation }) {
  return (
    <mesh position={position} rotation={rotation} scale={[1, 0.65, 0.72]} castShadow>
      <sphereGeometry args={[0.09, 18, 18]} />
      <meshStandardMaterial color="#4A2E1B" roughness={0.45} metalness={0.1} />
    </mesh>
  );
}

function HospitalityEcosystemGroup() {
  const groupRef = useRef(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    const targetX = state.pointer.y * 0.12;
    const targetY = state.pointer.x * 0.22;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, 0.05);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, 0.05);
  });

  return (
    <group ref={groupRef}>
      <Float speed={1.4} rotationIntensity={0.14} floatIntensity={0.28}>
        <PosTerminalModel />
      </Float>

      <Float speed={1.8} rotationIntensity={0.2} floatIntensity={0.35}>
        <EspressoCupModel />
      </Float>

      <Float speed={1.6} rotationIntensity={0.18} floatIntensity={0.3}>
        <QrStandModel />
      </Float>

      {/* Floating Espresso Beans */}
      <Float speed={2.1} floatIntensity={0.4}>
        <CoffeeBean position={[-0.95, 0.75, 0.3]} rotation={[0.4, 0.8, 0.2]} />
      </Float>
      <Float speed={1.9} floatIntensity={0.35}>
        <CoffeeBean position={[1.1, 0.85, -0.1]} rotation={[0.9, 0.2, 0.6]} />
      </Float>
      <Float speed={2.3} floatIntensity={0.38}>
        <CoffeeBean position={[-1.65, 0.35, -0.2]} rotation={[0.2, 1.1, 0.5]} />
      </Float>
    </group>
  );
}

/**
 * Interactive Three.js / React Three Fiber 3D centerpiece for the Hero section.
 */
export default function Hero3DScene() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.35, 4.4], fov: 38 }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.85} color="#FFF8EF" />
      <directionalLight
        position={[4, 6, 5]}
        intensity={1.55}
        color="#FFF5E6"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-4, 2, 3]} intensity={0.9} color="#C58B55" />
      <pointLight position={[3, -1, 2]} intensity={0.55} color="#A8B5A0" />

      <HospitalityEcosystemGroup />

      <ContactShadows
        position={[0, -1.15, 0]}
        opacity={0.32}
        scale={6.5}
        blur={2.4}
        far={2.5}
        color="#29231F"
      />
    </Canvas>
  );
}
