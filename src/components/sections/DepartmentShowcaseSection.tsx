import { Card3D } from '@/components/motion/Card3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { ALL_ARCHIVE_ENTRIES } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';
import type { Department } from '@/types';

const DEPARTMENTS_META: {
  key: Department;
  num: string;
  title: string;
  subtitle: string;
  img: string;
  isCutout: boolean;
}[] = [
  {
    key: 'MEN',
    num: '01',
    title: 'Men',
    subtitle: 'Jackets · Hoodies · Shirts · T-Shirts · Jeans · Knitwear · Boots · Bags',
    img: '/images/shell.jpg',
    isCutout: false,
  },
  {
    key: 'WOMEN',
    num: '02',
    title: 'Women',
    subtitle: 'Jackets · Kurtis · Tops · Jeans · Trousers · Sneakers',
    img: '/images/women/jacket-bone.jpg',
    isCutout: false,
  },
  {
    key: 'KIDS',
    num: '03',
    title: 'Kids',
    subtitle: 'Colorblock Jackets · Hoodies · T-Shirts · Cargo Jeans (4Y–10Y)',
    img: '/images/kids/jacket-cobalt.jpg',
    isCutout: false,
  },
];

export function DepartmentShowcaseSection() {
  const openDepartment = useAppStore((s) => s.openDepartment);

  return (
    <section className="home-band is-alt" id="archive" aria-label="Departments">
      <ScrollReveal>
        <div className="sec-head">
          <div>
            <div className="sec-kicker">02 — Departments</div>
            <h2 className="sec-title">Men, Women &amp; Kids</h2>
          </div>
          <p className="sec-sub">
            Select a department to enter its dedicated catalog, filter by garment
            category, inspect sizing, and shop directly.
          </p>
        </div>
      </ScrollReveal>

      <div className="dept-grid">
        {DEPARTMENTS_META.map((dept, idx) => {
          const count = ALL_ARCHIVE_ENTRIES.filter(
            (e) => e.department === dept.key
          ).length;

          return (
            <Card3D key={dept.key} index={idx} tiltStrength={10}>
              <button
                type="button"
                className="dept-card"
                data-cur={`Open ${dept.title}`}
                onClick={() => openDepartment(dept.key)}
              >
                <div className={`dept-media${dept.isCutout ? ' is-cutout' : ''}`}>
                  <span className="dept-num">{dept.num}</span>
                  <span className="dept-count">{count} Pieces</span>
                  <img src={dept.img} alt={`${dept.title} collection`} loading="lazy" />
                </div>

                <div className="dept-body">
                  <div className="dept-title-row">
                    <span className="dept-title">{dept.title}</span>
                    <span className="dept-arrow">Explore →</span>
                  </div>
                  <p className="dept-cats">{dept.subtitle}</p>
                </div>
              </button>
            </Card3D>
          );
        })}
      </div>
    </section>
  );
}
