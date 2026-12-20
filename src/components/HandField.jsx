import { useEffect, useRef } from 'react';

/**
 * Tangan partikel. Titik-titiknya diambil dari /data/hand-points.json
 * ([nx, ny, brightness] dalam koordinat 0..1 terhadap kotak tangan).
 * Prop `dispersed` = true memecah tangan, false menyusunnya lagi.
 */
export default function HandField({ dispersed, paused = false }) {
    const canvasRef = useRef(null);
    const apiRef = useRef(null);

    useEffect(() => {
        const cv = canvasRef.current;
        const ctx = cv.getContext('2d');
        const mouse = { x: -9999, y: -9999 };
        const st = { W: 0, H: 0, hw: 0, hh: 0, ox: 0, oy: 0, mode: 'assemble' };
        let parts = [];
        let raf = 0;
        let last = 0;
        let ready = false;
        let isPaused = false;
        let cancelled = false;

        function layout() {
            const r = cv.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            st.W = r.width;
            st.H = r.height;
            cv.width = st.W * dpr;
            cv.height = st.H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            st.hh = st.H * 0.92;
            st.hw = st.hh * (370 / 871);
            st.ox = st.W / 2 - st.hw / 2;
            st.oy = st.H * 0.05;
            for (const p of parts) {
                p.tx = st.ox + p.nx * st.hw;
                p.ty = st.oy + p.ny * st.hh;
            }
        }

        function scatter() {
            for (const p of parts) {
                p.x = Math.random() * st.W;
                p.y = Math.random() * st.H;
                p.vx = 0;
                p.vy = 0;
                p.a = 1;
            }
            st.mode = 'assemble';
        }

        function disperse() {
            st.mode = 'dispersed';
            const cx = st.W / 2;
            const cy = st.oy + st.hh / 2;
            for (const p of parts) {
                const dx = p.x - cx;
                const dy = p.y - cy;
                const d = Math.hypot(dx, dy) || 1;
                const s = 2 + Math.random() * 7;
                p.vx = (dx / d) * s + (Math.random() - 0.5) * 4;
                p.vy = (dy / d) * s + (Math.random() - 0.5) * 4;
            }
        }

        function frame(now = performance.now()) {
            raf = 0;
            if (isPaused || cancelled) return;
            const dt = last ? Math.min((now - last) / 16.6667, 2) : 1;
            last = now;
            ctx.clearRect(0, 0, st.W, st.H);
            const R = 90;
            const damp = Math.pow(0.89, dt);
            const fade = Math.pow(0.98, dt);
            for (const p of parts) {
                if (st.mode === 'assemble') {
                    p.vx += (p.tx - p.x) * 0.012 * dt;
                    p.vy += (p.ty - p.y) * 0.012 * dt;
                    p.vx *= damp;
                    p.vy *= damp;
                    const dx = p.x - mouse.x;
                    const dy = p.y - mouse.y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 < R * R) {
                        const d = Math.sqrt(d2) || 1;
                        const f = (1 - d / R) * 1.8 * dt;
                        p.vx += (dx / d) * f;
                        p.vy += (dy / d) * f;
                    }
                } else {
                    p.vx *= fade;
                    p.vy *= fade;
                    p.a *= fade;
                }
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.a > 0.01) {
                    ctx.fillStyle = `rgba(${p.v},${p.v},${p.v},${p.a})`;
                    ctx.fillRect(p.x, p.y, 1.8, 1.8);
                }
            }
            raf = requestAnimationFrame(frame);
        }

        const onMove = (e) => {
            const r = cv.getBoundingClientRect();
            mouse.x = e.clientX - r.left;
            mouse.y = e.clientY - r.top;
        };
        const onLeave = () => {
            mouse.x = -9999;
            mouse.y = -9999;
        };
        const onResize = () => layout();

        function setPaused(next) {
            isPaused = next;
            if (next) {
                if (raf) cancelAnimationFrame(raf);
                raf = 0;
            } else if (ready && !raf && !cancelled) {
                last = 0;
                raf = requestAnimationFrame(frame);
            }
        }

        fetch('/data/hand-points.json')
            .then((r) => r.json())
            .then((pts) => {
                if (cancelled) return;
                ready = true;
                parts = pts.map(([nx, ny, v]) => ({ nx, ny, v, x: 0, y: 0, vx: 0, vy: 0, a: 1, tx: 0, ty: 0 }));
                layout();
                scatter();
                if (!isPaused) {
                    last = 0;
                    raf = requestAnimationFrame(frame);
                }
            });

        window.addEventListener('resize', onResize);
        cv.addEventListener('pointermove', onMove);
        cv.addEventListener('pointerleave', onLeave);

        apiRef.current = { disperse, scatter, setPaused };

        return () => {
            cancelled = true;
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', onResize);
            cv.removeEventListener('pointermove', onMove);
            cv.removeEventListener('pointerleave', onLeave);
        };
    }, []);

    useEffect(() => {
        if (dispersed) apiRef.current?.disperse();
        else apiRef.current?.scatter();
    }, [dispersed]);

    useEffect(() => {
        apiRef.current?.setPaused(paused);
    }, [paused]);

    return <canvas ref={canvasRef} className={`hand-canvas${paused ? ' is-paused' : ''}`} />;
}
