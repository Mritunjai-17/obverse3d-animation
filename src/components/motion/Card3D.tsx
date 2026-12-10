import { useRef, type ReactNode } from 'react';
import {
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';

interface Card3DProps {
  children: ReactNode;
  index?: number;
  className?: string;
  enableLayout?: boolean;
  tiltStrength?: number;
}

const LANE_TRAVEL = [22, 42, 28, 48];

export function Card3D({
  children,
  index = 0,
  className = '',
  enableLayout = false,
  tiltStrength = 9,
}: Card3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(cardRef, { amount: 0.1 });

  const lane = index % 4;
  const fanSign = index % 2 === 0 ? 1 : -1;
  const travel = LANE_TRAVEL[lane];

  const { scrollY: pageScrollY } = useScroll();
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start end', 'end start'],
  });

  // Differential continuous scroll float
  const rawScrollY = useTransform(
    scrollYProgress,
    [0, 1],
    reduced ? [0, 0] : [travel, -travel]
  );
  const rawScrollZ = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    reduced ? [0, 0, 0] : [-30, 22, -20]
  );
  const rawScrollRx = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    reduced ? [0, 0, 0] : [11, 0, -8]
  );
  const rawScrollRy = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    reduced ? [0, 0, 0] : [fanSign * 5.5, 0, -fanSign * 4]
  );
  const rawScrollRz = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    reduced ? [0, 0, 0] : [fanSign * 1.3, 0, -fanSign * 1]
  );
  const rawScrollScale = useTransform(
    scrollYProgress,
    [0, 0.48, 1],
    reduced ? [1, 1, 1] : [0.94, 1.015, 0.96]
  );

  // Scroll-velocity buoyancy impulse
  const pageVelocity = useVelocity(pageScrollY);
  const velSwing = 12 + lane * 3;
  const rawVelY = useTransform(
    pageVelocity,
    [-2000, 0, 2000],
    reduced ? [0, 0, 0] : [velSwing, 0, -velSwing]
  );
  const rawVelRx = useTransform(
    pageVelocity,
    [-2000, 0, 2000],
    reduced ? [0, 0, 0] : [-4.5, 0, 4.5]
  );

  const springCfg = { stiffness: 130, damping: 22, mass: 0.65 };
  const velSpringCfg = { stiffness: 95, damping: 18, mass: 0.8 };

  const scrollY = useSpring(rawScrollY, springCfg);
  const scrollZ = useSpring(rawScrollZ, springCfg);
  const scrollRx = useSpring(rawScrollRx, springCfg);
  const scrollRy = useSpring(rawScrollRy, springCfg);
  const scrollRz = useSpring(rawScrollRz, springCfg);
  const scrollScale = useSpring(rawScrollScale, springCfg);

  const velY = useSpring(rawVelY, velSpringCfg);
  const velRx = useSpring(rawVelRx, velSpringCfg);

  const combinedY = useTransform([scrollY, velY], ([sy, vy]: number[]) => sy + vy);
  const combinedRx = useTransform([scrollRx, velRx], ([srx, vrx]: number[]) => srx + vrx);

  // Interactive pointer tilt
  const hoverRxRaw = useMotionValue(0);
  const hoverRyRaw = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacityRaw = useMotionValue(0);

  const hoverSpring = { stiffness: 240, damping: 22, mass: 0.5 };
  const hoverRx = useSpring(hoverRxRaw, hoverSpring);
  const hoverRy = useSpring(hoverRyRaw, hoverSpring);
  const glareOpacity = useSpring(glareOpacityRaw, { stiffness: 200, damping: 26 });

  const glareBg = useMotionTemplate`radial-gradient(320px circle at ${glareX}% ${glareY}%, rgba(91, 134, 255, 0.18), transparent 70%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType === 'touch' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    hoverRxRaw.set(-py * tiltStrength);
    hoverRyRaw.set(px * tiltStrength);
    glareX.set((px + 0.5) * 100);
    glareY.set((py + 0.5) * 100);
    glareOpacityRaw.set(1);
  };

  const handlePointerLeave = () => {
    hoverRxRaw.set(0);
    hoverRyRaw.set(0);
    glareOpacityRaw.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      layout={enableLayout}
      className={`card-3d-wrap ${className}`.trim()}
      style={{ perspective: 1100 }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <motion.div
        className="card-3d-scroll"
        style={{
          y: combinedY,
          z: scrollZ,
          rotateX: combinedRx,
          rotateY: scrollRy,
          rotateZ: scrollRz,
          scale: scrollScale,
          transformStyle: 'preserve-3d',
        }}
      >
        <motion.div
          className="card-3d-float"
          animate={reduced || !inView ? { y: 0 } : { y: [-4.5, 4.5, -4.5] }}
          transition={
            reduced || !inView
              ? { duration: 0.3 }
              : {
                  duration: 4.2 + lane * 0.55,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: (index % 5) * 0.3,
                }
          }
          style={{ transformStyle: 'preserve-3d' }}
        >
          <motion.div
            className="card-3d-hover"
            style={{
              rotateX: hoverRx,
              rotateY: hoverRy,
              transformStyle: 'preserve-3d',
            }}
          >
            {children}
            <motion.div
              className="card-3d-glare"
              aria-hidden="true"
              style={{
                background: glareBg,
                opacity: glareOpacity,
              }}
            />
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
