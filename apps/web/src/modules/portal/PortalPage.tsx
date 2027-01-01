import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../app/AuthContext';
import { AmbientCanvas } from './AmbientCanvas';

const PANELS = [
  { to: '/chat', icon: '💬', title: 'Messenger', sub: 'E2EE · PRIVATE', desc: 'گفت‌وگوی سرتاسری رمزنگاری‌شده روی سرور خودت، با پروفایل و گیفت داخل خود پیام‌رسان.' },
  { to: '/gifts', icon: '🎁', title: 'Stars & Gifts', sub: 'COLLECT · GIFT', desc: 'اعتبار داخلی، فروشگاه هدیه، کلکسیون یکتا و قاب و بنر اختصاصی برای پروفایل تو.' },
  { to: '/files', icon: '🗂️', title: 'Workspace', sub: 'FILES · ARCHIVE', desc: 'فایل‌ها، آرشیو و جست‌وجوی سراسری با مالکیت کامل داده‌ها.' },
  { to: '/system-status', icon: '🛰️', title: 'System', sub: 'STATUS · CONTROL', desc: 'سلامت سرویس‌ها و کنترل کامل زیرساخت، در یک نگاه آرام.' },
];

function KineticTitle() {
  const lines = ["Let's make", 'a miracle.'];
  let index = 0;
  return (
    <h1 className="fluent-title" dir="ltr">
      {lines.map((line, li) => (
        <span key={line} className={li === 1 ? 'fluent-title-thin' : undefined}>
          {[...line].map((ch) => {
            const i = index++;
            return (
              <span key={i} className="fluent-ch" style={{ animationDelay: `${i * 45}ms` }}>
                {ch === ' ' ? '\u00a0' : ch}
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

export function PortalPage() {
  const { user } = useAuth();
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Scroll reveal
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add('in')),
      { threshold: 0.18 },
    );
    root.querySelectorAll('.rv').forEach((el) => io.observe(el));

    // Panels open with scroll (reference videos) + hover
    const panels = [...root.querySelectorAll<HTMLElement>('.fluent-panel')];
    const setHot = (i: number) => panels.forEach((p, j) => p.classList.toggle('hot', j === i));
    setHot(1);
    panels.forEach((p, i) => p.addEventListener('mouseenter', () => setHot(i)));

    // Spring physics: magnetic chips + tilt composer + scroll-velocity skew
    type Spring = { x: number; y: number; vx: number; vy: number; tx: number; ty: number };
    const spring = (): Spring => ({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 });
    const step = (s: Spring, stiff: number, damp: number, dt: number) => {
      s.vx += ((s.tx - s.x) * stiff - s.vx * damp) * dt;
      s.vy += ((s.ty - s.y) * stiff - s.vy * damp) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    };
    const mags = [...root.querySelectorAll<HTMLElement>('.fluent-chip')].map((el) => ({ el, s: spring() }));
    mags.forEach((m) => {
      m.el.addEventListener('pointermove', (e) => {
        const r = m.el.getBoundingClientRect();
        m.s.tx = (e.clientX - r.left - r.width / 2) * 0.32;
        m.s.ty = (e.clientY - r.top - r.height / 2) * 0.42;
      });
      m.el.addEventListener('pointerleave', () => {
        m.s.tx = 0;
        m.s.ty = 0;
      });
    });
    const composer = root.querySelector<HTMLElement>('.fluent-composer');
    const tilt = { rx: spring(), ry: spring() };
    composer?.addEventListener('pointermove', (e) => {
      const r = composer.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      tilt.ry.tx = (px - 0.5) * 7;
      tilt.rx.tx = (0.5 - py) * 6;
      composer.style.setProperty('--gx', `${px * 100}%`);
      composer.style.setProperty('--gy', `${py * 100}%`);
    });
    composer?.addEventListener('pointerleave', () => {
      tilt.rx.tx = 0;
      tilt.ry.tx = 0;
    });

    let raf = 0;
    let lastT = performance.now();
    let lastY = window.scrollY;
    let skew = 0;
    const velEls = [...root.querySelectorAll<HTMLElement>('.fluent-panels,.fluent-bigline')];
    const panelsEl = root.querySelector<HTMLElement>('.fluent-panels');
    const frame = (t: number) => {
      const dt = Math.min(0.032, (t - lastT) / 1000);
      lastT = t;
      mags.forEach((m) => {
        step(m.s, 180, 16, dt);
        m.el.style.transform = `translate(${m.s.x.toFixed(2)}px,${m.s.y.toFixed(2)}px)`;
      });
      if (composer) {
        step(tilt.rx, 90, 14, dt);
        step(tilt.ry, 90, 14, dt);
        composer.style.transform = `perspective(1100px) rotateX(${tilt.rx.x.toFixed(2)}deg) rotateY(${tilt.ry.x.toFixed(2)}deg) rotate(-.6deg)`;
      }
      const vy = window.scrollY - lastY;
      lastY = window.scrollY;
      skew += (Math.max(-3.2, Math.min(3.2, vy * 0.06)) - skew) * 0.08;
      velEls.forEach((el) => {
        el.style.transform = `skewY(${skew.toFixed(3)}deg)`;
      });
      if (panelsEl && !panelsEl.matches(':hover')) {
        const r = panelsEl.getBoundingClientRect();
        const vh = window.innerHeight;
        if (r.top < vh && r.bottom > 0) {
          const prog = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height * 0.6)));
          setHot(Math.min(panels.length - 1, Math.floor(prog * panels.length)));
        }
      }
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const marquee = 'MESSENGER ✦ STARS ✦ GIFTS ✦ FILES ✦ ARCHIVE ✦ SEARCH ✦ PRIVATE BY DESIGN ✦ ';

  return (
    <section className="fluent-portal" ref={rootRef}>
      <AmbientCanvas />
      <div className="fluent-hero">
        <p className="fluent-kicker rv">PERSONAL COMMAND CENTER</p>
        <KineticTitle />
        <p className="fluent-lead rv">
          محیط دیجیتال خصوصی تو؛ پیام‌رسان رمزنگاری‌شده، هدیه و ستاره، فایل و آرشیو —
          در یک فضای شیشه‌ای، نورانی و آرام که روی زیرساخت خودت زندگی می‌کند.
          {user ? <> خوش برگشتی، {user.displayName} 🌸</> : null}
        </p>
        <Link to="/chat" className="fluent-composer rv" dir="ltr">
          <span className="fluent-glow" aria-hidden="true" />
          <span className="fluent-glare" aria-hidden="true" />
          <span className="fluent-composer-txt">Let&apos;s make</span>
          <span className="fluent-caret" aria-hidden="true" />
          <span className="fluent-composer-txt fluent-ghost">a miracle</span>
        </Link>
        <div className="fluent-chips rv">
          <Link className="fluent-chip" to="/chat">💬 Messenger</Link>
          <Link className="fluent-chip" to="/gifts">🎁 Stars &amp; Gifts</Link>
          <Link className="fluent-chip" to="/search">🌐 Search</Link>
          <Link className="fluent-chip" to="/dashboard">⌂ Dashboard</Link>
        </div>
      </div>

      <div className="fluent-marquee rv" dir="ltr" aria-hidden="true">
        <div className="fluent-marquee-track">
          {[0, 1, 2, 3].map((i) => (
            <span key={i}>{marquee}</span>
          ))}
        </div>
      </div>

      <p className="fluent-scroll-note rv">SCROLL — THE SPACE OPENS</p>
      <div className="fluent-panels rv">
        {PANELS.map((panel, i) => (
          <Link key={panel.to} to={panel.to} className="fluent-panel">
            <span className="fluent-panel-num">0{i + 1}</span>
            <span className="fluent-panel-ico" aria-hidden="true">{panel.icon}</span>
            <strong dir="ltr">{panel.title}</strong>
            <span className="fluent-panel-sub">{panel.sub}</span>
            <p>{panel.desc}</p>
          </Link>
        ))}
      </div>

      <div className="fluent-dawn">
        <p className="fluent-bigline rv" dir="ltr">
          One universe,<span> beautifully lit.</span>
        </p>
        <p className="fluent-lead rv">
          Portal و Messenger یک زبان مادی مشترک دارند: شیشه مات، نور گرم و حرکتی که نفس می‌کشد، نه اینکه بپرد.
        </p>
      </div>
    </section>
  );
}
