import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { LookItem, ProductCategory } from '@/types';

type RigPreset = 'studio' | 'cobalt' | 'xray';

interface GarmentViewer3DProps {
  item: LookItem;
  colorHex: string;
}

function createRipstopTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#b4b4b4';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 128; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(128, i);
      ctx.stroke();
    }
    ctx.fillStyle = '#5e5e5e';
    for (let x = 2; x < 128; x += 8) {
      for (let y = 2; y < 128; y += 8) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  return tex;
}

function getFabricFinish(cat?: ProductCategory) {
  switch (cat) {
    case 'JACKETS':
    case 'VESTS':
      return { roughness: 0.36, metalness: 0.14, clearcoat: 0.28, sheen: 0.65 };
    case 'FOOTWEAR':
    case 'BAGS':
      return { roughness: 0.28, metalness: 0.22, clearcoat: 0.35, sheen: 0.35 };
    case 'KNITWEAR':
    case 'HOODIES':
    case 'TSHIRTS':
      return { roughness: 0.84, metalness: 0.04, clearcoat: 0.05, sheen: 0.85 };
    default:
      return { roughness: 0.56, metalness: 0.09, clearcoat: 0.12, sheen: 0.55 };
  }
}

function GarmentSculpture({
  item,
  colorHex,
  preset,
}: {
  item: LookItem;
  colorHex: string;
  preset: RigPreset;
}) {
  const rigRef = useRef<THREE.Group>(null);
  const bumpMap = useMemo(() => createRipstopTexture(), []);

  useEffect(() => {
    return () => {
      bumpMap.dispose();
    };
  }, [bumpMap]);

  const finish = useMemo(() => getFabricFinish(item.category), [item.category]);
  const baseColor = useMemo(() => new THREE.Color(colorHex || '#1d1f26'), [colorHex]);
  const wire = preset === 'xray';

  useFrame((state, delta) => {
    if (!rigRef.current) return;
    const t = state.clock.getElapsedTime();
    rigRef.current.position.y = Math.sin(t * 1.4) * 0.035;
    rigRef.current.rotation.y += delta * 0.08;
  });

  const fabricProps = {
    color: wire ? '#5b86ff' : baseColor,
    roughness: finish.roughness,
    metalness: finish.metalness,
    clearcoat: finish.clearcoat,
    sheen: finish.sheen,
    sheenColor: new THREE.Color('#5b86ff'),
    bumpMap: wire ? null : bumpMap,
    bumpScale: 0.015,
    wireframe: wire,
  };

  const hardwareProps = {
    color: '#0e1015',
    roughness: 0.25,
    metalness: 0.85,
    wireframe: wire,
  };

  const accentProps = {
    color: '#1747e6',
    roughness: 0.32,
    metalness: 0.45,
    wireframe: wire,
  };

  const cat = item.category ?? 'JACKETS';
  const isLower = cat === 'JEANS' || cat === 'TROUSERS';
  const isShoe = cat === 'FOOTWEAR';
  const isBag = cat === 'BAGS';
  const isKurti = cat === 'KURTIS';
  const hasSleeves = !isLower && !isShoe && !isBag && cat !== 'VESTS';
  const torsoHeight = isKurti ? 1.42 : cat === 'TSHIRTS' || cat === 'TOPS' ? 0.96 : 1.12;

  return (
    <group ref={rigRef}>
      <Float speed={1.4} rotationIntensity={0.08} floatIntensity={0.14}>
        {isLower ? (
          <group position={[0, 0.04, 0]}>
            {/* Waistband */}
            <mesh position={[0, 0.66, 0]} castShadow>
              <cylinderGeometry args={[0.38, 0.4, 0.14, 28]} />
              <meshPhysicalMaterial {...fabricProps} />
            </mesh>
            {/* Belt Hardware */}
            <mesh position={[0, 0.67, 0.39]}>
              <boxGeometry args={[0.14, 0.08, 0.04]} />
              <meshStandardMaterial {...accentProps} />
            </mesh>
            {/* Left & Right Articulated Legs */}
            {([-0.19, 0.19] as const).map((x, idx) => (
              <group key={x} position={[x, 0.02, 0]} rotation={[0, 0, idx === 0 ? 0.035 : -0.035]}>
                <mesh>
                  <cylinderGeometry args={[0.18, 0.155, 1.24, 24]} />
                  <meshPhysicalMaterial {...fabricProps} />
                </mesh>
                {/* Cargo Pocket */}
                <mesh position={[idx === 0 ? -0.17 : 0.17, 0.16, 0.04]}>
                  <boxGeometry args={[0.09, 0.28, 0.18]} />
                  <meshPhysicalMaterial {...fabricProps} />
                </mesh>
                {/* Articulated Knee Dart */}
                <mesh position={[0, -0.05, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.09, 0.012, 8, 20]} />
                  <meshStandardMaterial {...hardwareProps} />
                </mesh>
              </group>
            ))}
          </group>
        ) : isShoe ? (
          <group position={[0, -0.12, 0]} rotation={[0.08, -0.5, 0]}>
            {/* Sculpted Midsole / Vibram Lug */}
            <mesh position={[0, -0.22, 0.08]}>
              <boxGeometry args={[0.52, 0.16, 1.18]} />
              <meshStandardMaterial {...hardwareProps} />
            </mesh>
            {/* Cobalt Sole Plate */}
            <mesh position={[0, -0.14, 0.08]}>
              <boxGeometry args={[0.48, 0.04, 1.12]} />
              <meshStandardMaterial {...accentProps} />
            </mesh>
            {/* Upper Boot Body */}
            <mesh position={[0, 0.08, 0.12]}>
              <boxGeometry args={[0.44, 0.42, 0.92]} />
              <meshPhysicalMaterial {...fabricProps} />
            </mesh>
            {/* High Ankle Cuff */}
            <mesh position={[0, 0.42, -0.16]}>
              <cylinderGeometry args={[0.21, 0.23, 0.56, 24]} />
              <meshPhysicalMaterial {...fabricProps} />
            </mesh>
            {/* Modular Ankle Strap */}
            <mesh position={[0, 0.36, -0.16]}>
              <cylinderGeometry args={[0.225, 0.225, 0.07, 24]} />
              <meshStandardMaterial {...hardwareProps} />
            </mesh>
          </group>
        ) : isBag ? (
          <group position={[0, 0.05, 0]} rotation={[0.1, -0.35, -0.15]}>
            {/* 1680D Sling Shell */}
            <mesh>
              <boxGeometry args={[0.92, 0.56, 0.28]} />
              <meshPhysicalMaterial {...fabricProps} />
            </mesh>
            {/* Diagonal Storm Flap */}
            <mesh position={[0, 0.06, 0.15]}>
              <boxGeometry args={[0.88, 0.32, 0.04]} />
              <meshPhysicalMaterial {...fabricProps} />
            </mesh>
            {/* Anodized Buckle */}
            <mesh position={[0.18, -0.02, 0.19]}>
              <boxGeometry args={[0.14, 0.11, 0.05]} />
              <meshStandardMaterial {...accentProps} />
            </mesh>
            {/* Carry Strap Loop */}
            <mesh position={[0, 0.35, -0.02]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.48, 0.032, 12, 36, Math.PI]} />
              <meshStandardMaterial {...hardwareProps} />
            </mesh>
          </group>
        ) : (
          <group position={[0, isKurti ? -0.06 : 0.02, 0]}>
            {/* Main Torso Shell */}
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.37, isKurti ? 0.48 : 0.41, torsoHeight, 32]} />
              <meshPhysicalMaterial {...fabricProps} />
            </mesh>
            {/* Shoulder Yoke */}
            <mesh position={[0, torsoHeight * 0.42, 0]} scale={[1.18, 0.42, 0.72]}>
              <sphereGeometry args={[0.41, 24, 16]} />
              <meshPhysicalMaterial {...fabricProps} />
            </mesh>
            {/* Storm Collar / Hood Rim */}
            <mesh position={[0, torsoHeight * 0.53, -0.02]}>
              <cylinderGeometry args={[0.2, 0.23, 0.22, 24, 1, true]} />
              <meshPhysicalMaterial {...fabricProps} side={THREE.DoubleSide} />
            </mesh>
            {/* Front Sealed Seam / Zipper Line */}
            <mesh position={[0, 0.03, 0.4]}>
              <boxGeometry args={[0.03, torsoHeight * 0.88, 0.03]} />
              <meshStandardMaterial {...hardwareProps} />
            </mesh>
            {/* Modular Chest Strap */}
            <mesh position={[0, torsoHeight * 0.15, 0]}>
              <cylinderGeometry args={[0.39, 0.39, 0.07, 28]} />
              <meshStandardMaterial {...hardwareProps} />
            </mesh>
            <mesh position={[0.08, torsoHeight * 0.15, 0.39]}>
              <boxGeometry args={[0.11, 0.09, 0.04]} />
              <meshStandardMaterial {...accentProps} />
            </mesh>
            {/* Articulated Sleeves */}
            {hasSleeves &&
              ([-1, 1] as const).map((dir) => (
                <group
                  key={dir}
                  position={[dir * 0.5, torsoHeight * 0.22, 0]}
                  rotation={[0.08, 0, dir * 0.24]}
                >
                  <mesh position={[0, -0.26, 0]}>
                    <cylinderGeometry args={[0.13, 0.105, 0.86, 20]} />
                    <meshPhysicalMaterial {...fabricProps} />
                  </mesh>
                  {/* Sleeve Cuff Strap */}
                  <mesh position={[0, -0.62, 0]}>
                    <cylinderGeometry args={[0.112, 0.112, 0.06, 20]} />
                    <meshStandardMaterial {...hardwareProps} />
                  </mesh>
                </group>
              ))}
          </group>
        )}
      </Float>

      {/* Studio Floor Calibration Rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.12, 0]}>
        <ringGeometry args={[0.92, 0.945, 64]} />
        <meshBasicMaterial color="#1747e6" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.13, 0]}>
        <ringGeometry args={[1.28, 1.29, 64]} />
        <meshBasicMaterial color="#f4f4f2" transparent opacity={0.14} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function GarmentViewer3D({ item, colorHex }: GarmentViewer3DProps) {
  const [preset, setPreset] = useState<RigPreset>('studio');
  const [autoRotate, setAutoRotate] = useState(true);

  return (
    <div className="gv3d-root">
      <div className="gv3d-hud-top">
        <div className="gv3d-pills">
          {(
            [
              { key: 'studio', label: 'Studio' },
              { key: 'cobalt', label: 'Cobalt Rim' },
              { key: 'xray', label: 'X-Ray Mesh' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`gv3d-pill${preset === opt.key ? ' is-active' : ''}`}
              onClick={() => setPreset(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`gv3d-pill${autoRotate ? ' is-active' : ''}`}
          onClick={() => setAutoRotate((v) => !v)}
        >
          {autoRotate ? 'Auto-Orbit ON' : 'Paused'}
        </button>
      </div>

      <Canvas
        camera={{ position: [0.35, 0.25, 3.25], fov: 38 }}
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={preset === 'cobalt' ? 0.35 : 0.72} />
        <directionalLight
          position={[3, 4, 3]}
          intensity={preset === 'cobalt' ? 1.1 : 1.75}
          color="#ffffff"
        />
        <pointLight
          position={[-3.2, 1.5, -2.5]}
          intensity={preset === 'cobalt' ? 6.5 : 3.2}
          color="#1747e6"
        />
        <pointLight
          position={[2.5, -1.5, 2.2]}
          intensity={1.4}
          color="#9cb5ff"
        />

        <GarmentSculpture item={item} colorHex={colorHex} preset={preset} />

        <OrbitControls
          enablePan={false}
          enableDamping
          dampingFactor={0.07}
          minDistance={2.1}
          maxDistance={4.8}
          autoRotate={autoRotate}
          autoRotateSpeed={1.65}
        />
      </Canvas>

      <div className="gv3d-hint">
        DRAG TO ORBIT 360° · SCROLL TO ZOOM · {item.code} SPECIMEN
      </div>
    </div>
  );
}
