import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import type { Group } from 'three';
import { useAppStore } from '@/store/useAppStore';

function ObsidianRig() {
  const groupRef = useRef<Group>(null);
  const currentIndex = useAppStore((s) => s.currentIndex);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const targetRotY = currentIndex * 0.55 + state.pointer.x * 0.22;
    const targetRotX = state.pointer.y * 0.14;
    groupRef.current.rotation.y += (targetRotY - groupRef.current.rotation.y) * Math.min(1, delta * 2.5);
    groupRef.current.rotation.x += (targetRotX - groupRef.current.rotation.x) * Math.min(1, delta * 2.5);
  });

  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[4, 3, 4]} intensity={2.4} color="#1747e6" />
      <pointLight position={[-4, -3, 2]} intensity={1.2} color="#f4f4f2" />

      <group ref={groupRef}>
        <Float speed={1.2} rotationIntensity={0.25} floatIntensity={0.4}>
          <mesh rotation={[0.45, 0.2, 0]}>
            <torusGeometry args={[2.55, 0.008, 16, 120]} />
            <meshBasicMaterial color="#1747e6" transparent opacity={0.34} />
          </mesh>
          <mesh rotation={[-0.55, 0.8, 0.2]}>
            <torusGeometry args={[3.15, 0.005, 12, 120]} />
            <meshBasicMaterial color="#f4f4f2" transparent opacity={0.14} />
          </mesh>
          <mesh scale={1.85}>
            <icosahedronGeometry args={[1, 1]} />
            <meshBasicMaterial color="#f4f4f2" wireframe transparent opacity={0.055} />
          </mesh>
        </Float>
      </group>

      <Sparkles
        count={75}
        scale={[10, 6, 4]}
        size={1.6}
        speed={0.25}
        opacity={0.35}
        color="#5b86ff"
      />
    </>
  );
}

export function StudioBackdrop3D() {
  return (
    <div className="stage-3d" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 5.8], fov: 42 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true }}
      >
        <ObsidianRig />
      </Canvas>
    </div>
  );
}
