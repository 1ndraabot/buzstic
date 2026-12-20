import { useEffect, useMemo, useRef } from 'react';
import { ANIMATION_SECONDS } from '../lib/analysis';

// Timeline fase di bawah ditulis dalam skala 6 detik, lalu dipetakan ke
// siklus animasi 8 detik (lihat `time` → `t` di dalam render()).
const TIMELINE_BASE_SECONDS = 6;
const TIME_SCALE = TIMELINE_BASE_SECONDS / ANIMATION_SECONDS;

/* ---- deterministic helpers: pola bar mengikuti teks yang dianalisis ---- */
function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const BAR_COUNT_HALF = 23;
const BAR_STEP = 5.6;
const TAU = Math.PI * 2;

function buildBars(text) {
    const rand = mulberry32(hashString(text || 'comment'));
    const rows = [];
    let drift = 0;

    for (let side = 0; side < 2; side += 1) {
        for (let i = 0; i < BAR_COUNT_HALF; i += 1) {
            const dist = 8 + i * BAR_STEP;
            const y = side === 0 ? -dist : dist;
            const fromEdge = 1 - i / (BAR_COUNT_HALF - 1); // 1 dekat tengah, 0 dekat tepi
            const envelope = 0.32 + 0.68 * Math.pow(fromEdge, 0.62);
            drift = drift * 0.5 + (rand() - 0.5) * 0.55;
            const jitter = 0.66 + rand() * 0.42;
            const len = Math.max(14, Math.min(142, 150 * envelope * (jitter + drift * 0.45) * 0.94));

            rows.push({
                y,
                len,
                top: side === 0,
                delay: rand() * 1.4,
                dur: 0.7 + rand() * 0.8,
                min: 0.55 + rand() * 0.28,
            });
        }
    }

    return rows;
}

const DOTS = Array.from({ length: 15 }, (_, i) => {
    const deg = 230 - (100 * i) / 14;
    const rad = (deg * Math.PI) / 180;
    return { x: Math.cos(rad) * 118, y: Math.sin(rad) * 118 };
});

/* ---- easing & timeline helpers (tanpa library, satu pass per frame) ---- */
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const linear = (t) => t;
const outQuad = (t) => 1 - (1 - t) * (1 - t);
const outCubic = (t) => 1 - Math.pow(1 - t, 3);
const inQuad = (t) => t * t;
const inOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const seg = (t, start, dur, ease = linear) => ease(clamp01((t - start) / dur));

const FG = '#f2f2f2';
const ACC = [255, 42, 42];
const FG_RGB = [242, 242, 242];
const FONT = '"Helvetica Neue", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

// colorT: 0 = putih (saat menganalisis / hasil Non-buzzer), 1 = merah (Buzzer)
function accentAt(colorT) {
    if (colorT <= 0) return FG;
    const r = Math.round(FG_RGB[0] + (ACC[0] - FG_RGB[0]) * colorT);
    const g = Math.round(FG_RGB[1] + (ACC[1] - FG_RGB[1]) * colorT);
    const b = Math.round(FG_RGB[2] + (ACC[2] - FG_RGB[2]) * colorT);
    return `rgb(${r},${g},${b})`;
}

function strokeCircle(ctx, x, y, r, color, lw = 0.9) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.stroke();
}

function node(ctx, x, y, r = 4.6) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.strokeStyle = 'rgba(236,232,225,.38)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
}

function verticalLabel(ctx, text, x, y, size, weight, fill, alpha) {
    if (alpha <= 0.001) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.globalAlpha = ctx._baseAlpha * alpha;
    ctx.fillStyle = fill;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    ctx.restore();
}

function statusText(ctx, text, x, y, align, alpha, size) {
    if (alpha <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = ctx._baseAlpha * alpha;
    ctx.font = `300 ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000';
    ctx.strokeText(text, x, y + 0.5);
    ctx.fillStyle = FG;
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
}

function drawBars(ctx, bars, barTime, accent, baseAlpha, opacity, reduce) {
    if (opacity <= 0.001) return;
    ctx.save();
    ctx.fillStyle = accent;
    for (let i = 0; i < bars.length; i += 1) {
        const b = bars[i];
        let factor = 1;
        if (!reduce) {
            const local = barTime + b.delay;
            const it = Math.floor(local / b.dur);
            const p = local / b.dur - it;
            const phase = inOutQuad(clamp01(p));
            factor = it % 2 === 0 ? 1 - (1 - b.min) * phase : b.min + (1 - b.min) * phase;
        }
        ctx.globalAlpha = baseAlpha * opacity * (b.top ? 1 : 0.4);
        const len = b.len * factor;
        ctx.fillRect(-len, b.y - 1, len, 2);
    }
    ctx.restore();
}

function render(ctx, W, H, dpr, time, bars, result, labels, colorT, reduce, firstCycle, barTime = time * TIME_SCALE, skipBars = false) {
    const t = time * TIME_SCALE;
    const unit = (H * 1.3) / 1000;
    const accent = accentAt(colorT);
    const steps = labels.analysisSteps || [];

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(unit, unit);

    /* ---------------- orbit & nodes (di luar disc) ---------------- */
    strokeCircle(ctx, 0, 0, 230, 'rgba(236,232,225,.09)');

    const orbitT = reduce ? 0 : t / TIMELINE_BASE_SECONDS;
    ctx.save();
    ctx.rotate(12 * orbitT * (Math.PI / 180));
    strokeCircle(ctx, 0, 0, 330, 'rgba(236,232,225,.09)');
    node(ctx, -270.3, -189.3);
    node(ctx, 270.3, 189.3);
    ctx.restore();

    ctx.save();
    ctx.rotate(-10 * orbitT * (Math.PI / 180));
    strokeCircle(ctx, 0, 0, 420, 'rgba(236,232,225,.09)');
    node(ctx, -370.8, 197.2);
    node(ctx, 370.8, -197.2);
    ctx.restore();

    ctx.save();
    ctx.rotate(7 * orbitT * (Math.PI / 180));
    strokeCircle(ctx, 24, -12, 272, 'rgba(236,232,225,.06)');
    node(ctx, -222.5, -127, 4.2);
    ctx.restore();

    strokeCircle(ctx, 0, 0, 510, 'rgba(236,232,225,.045)');

    ctx.save();
    ctx.font = `400 7px ${FONT}`;
    ctx.fillStyle = 'rgba(236,232,225,.24)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(-462, 0);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('BUZZER', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(462, 0);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('TRACKER', 0, 0);
    ctx.restore();
    ctx.restore();

    /* ---------------- disc ---------------- */
    // Entrance hanya di siklus pertama; saat loop disc sudah dalam keadaan penuh
    const enter = firstCycle ? outCubic(clamp01(t / 0.55)) : 1;
    const discScale = 0.94 + 0.06 * enter;
    const discAlpha = 0.35 + 0.65 * enter;

    ctx.save();
    ctx.scale(discScale, discScale);
    ctx._baseAlpha = discAlpha;

    // cincin dasar disc
    ctx.globalAlpha = discAlpha;
    strokeCircle(ctx, 0, 0, 150, 'rgba(236,232,225,.26)', 1.1);

    // bar waveform di kiri garis tengah
    const barsOpacity = t < 1.9 ? 1
        : t < 2.25 ? 1 - clamp01((t - 1.9) / 0.35)
            : t < 4.85 ? 0
                : clamp01((t - 4.85) / 0.45);

    if (!skipBars && barsOpacity > 0.001) {
        drawBars(ctx, bars, barTime, accent, discAlpha, barsOpacity, reduce);
    }

    // fase A: setengah kanan disc terisi + lingkaran pemotong bergeser
    const stageAOpacity = t < 0.3 ? 0
        : t < 1.9 ? 1
            : t < 2.15 ? 1 - clamp01((t - 1.9) / 0.25)
                : 0;
    if (stageAOpacity > 0.001) {
        ctx.save();
        ctx.globalAlpha = discAlpha * stageAOpacity;
        ctx.beginPath();
        ctx.arc(0, 0, 150, 0, TAU);
        ctx.clip();

        const fs = inOutQuad(clamp01((t - 0.3) / 1.45));
        const cutCx = 300 + (165 - 300) * inOutQuad(clamp01((t - 0.55) / 1.2));
        if (fs > 0.015) {
            // garis-garis scan halus mengisi setengah kanan disc (tanpa blok solid)
            ctx.save();
            ctx.beginPath();
            ctx.arc(0, 0, 150, 0, TAU);
            ctx.clip();

            // lubang lingkaran pemindai
            ctx.beginPath();
            ctx.rect(0, -150, 150 * fs, 300);
            ctx.arc(cutCx, 0, 128, 0, TAU);
            ctx.clip('evenodd');

            ctx.globalAlpha = discAlpha * stageAOpacity * 0.30;
            ctx.fillStyle = accent;
            for (let y = -146; y <= 146; y += 6.5) {
                ctx.fillRect(0, y, 150 * fs, 1);
            }
            ctx.restore();
        }

        // cincin tipis lingkaran pemindai
        ctx.globalAlpha = discAlpha * stageAOpacity * 0.36;
        ctx.beginPath();
        ctx.arc(cutCx, 0, 128, 0, TAU);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }

    // fase B: sabit merah (disc dipotong lingkaran) + titik orbit + caption tahapan
    const stageBIn = outCubic(clamp01((t - 2.15) / 0.4));
    const stageBOut = inQuad(clamp01((t - 4.6) / 0.5));
    const stageBOpacity = stageBIn * (1 - stageBOut);
    if (stageBOpacity > 0.001) {
        ctx.save();
        const sbScale = 1 + 0.05 * stageBOut;
        ctx.scale(sbScale, sbScale);

        // sabit tanpa blok isi: hanya garis tepi + tick radial tipis (HUD)
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, 150, 0, TAU);
        ctx.arc(40.5, 0, 81, 0, TAU);
        ctx.clip('evenodd');
        ctx.globalAlpha = discAlpha * stageBOpacity * 0.42;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        for (let i = 0; i < 72; i += 1) {
            const a = (i / 72) * TAU;
            const c = Math.cos(a);
            const s = Math.sin(a);
            ctx.moveTo(c * 138, s * 138);
            ctx.lineTo(c * 147, s * 147);
        }
        ctx.stroke();
        ctx.restore();

        // garis tepi sabit sebagai aksen, bukan blok merah penuh
        ctx.globalAlpha = discAlpha * stageBOpacity * 0.82;
        ctx.beginPath();
        ctx.arc(0, 0, 150, 0, TAU);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.globalAlpha = discAlpha * stageBOpacity * 0.38;
        ctx.beginPath();
        ctx.arc(40.5, 0, 81, 0, TAU);
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#fff';
        for (let i = 0; i < DOTS.length; i += 1) {
            const dotA = clamp01((t - (2.45 + i * 0.055)) / 0.18);
            if (dotA <= 0) continue;
            ctx.globalAlpha = discAlpha * stageBOpacity * 0.9 * dotA;
            ctx.beginPath();
            ctx.arc(DOTS[i].x, DOTS[i].y, 2.1, 0, TAU);
            ctx.fill();
        }

        verticalLabel(ctx, labels.analysisScore, 136, 0, 6.8, 400, '#fff', 0.92 * stageBOpacity);

        const starts = [2.4, 3.22, 3.98];
        const ends = [3.02, 3.78, 4.55];
        for (let i = 0; i < Math.min(steps.length, 3); i += 1) {
            const op = clamp01((t - starts[i]) / 0.18) * (1 - clamp01((t - ends[i]) / 0.16));
            if (op <= 0.001) continue;
            ctx.globalAlpha = discAlpha * stageBOpacity * op;
            ctx.fillStyle = FG;
            ctx.font = `400 10px ${FONT}`;
            // sejajar dengan garis lurus (sumbu horizontal), di kanan marker
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(steps[i], 18, 0);
        }
        ctx.restore();
    }

    // ring aksen
    const accentOp = t < 0.3 ? 0
        : t < 0.6 ? clamp01((t - 0.3) / 0.3)
            : t < 4.95 ? 1
                : t < 5.4 ? 1 - outQuad(clamp01((t - 4.95) / 0.45))
                    : 0;
    if (accentOp > 0.001) {
        ctx.globalAlpha = discAlpha * accentOp;
        strokeCircle(ctx, 0, 0, 150, accent, 1.7);
    }

    // sumbu kanan (hanya saat fase B)
    const axisRightOp = t < 2.15 ? 0
        : t < 2.55 ? outQuad(clamp01((t - 2.15) / 0.4))
            : t < 4.65 ? 1
                : t < 5.0 ? 1 - clamp01((t - 4.65) / 0.35)
                    : 0;
    if (axisRightOp > 0.001) {
        ctx.globalAlpha = discAlpha * axisRightOp;
        ctx.beginPath();
        ctx.moveTo(7, 0);
        ctx.lineTo(500, 0);
        ctx.strokeStyle = 'rgba(236,232,225,.36)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.globalAlpha = discAlpha * axisRightOp;
        node(ctx, 405, 0);
    }

    // garis kiri + marker yang bergeser
    const mx = t < 0.35 ? 0
        : t < 1.8 ? 112 * inOutQuad(clamp01((t - 0.35) / 1.45))
            : t < 2.0 ? 112
                : t < 2.65 ? 112 * (1 - inOutQuad(clamp01((t - 2.0) / 0.65)))
                    : 0;
    const countLeftOp = t < 0.5 ? 0
        : t < 0.68 ? clamp01((t - 0.5) / 0.18)
            : t < 2.02 ? 1
                : t < 2.2 ? 1 - clamp01((t - 2.02) / 0.18)
                    : 0;
    const markerCoreOp = t < 2.3 ? 0
        : t < 2.6 ? clamp01((t - 2.3) / 0.3)
            : t < 4.7 ? 1
                : t < 5.0 ? 1 - clamp01((t - 4.7) / 0.3)
                    : 0;

    ctx.save();
    ctx.translate(mx, 0);
    ctx.globalAlpha = discAlpha;
    ctx.beginPath();
    ctx.moveTo(-520, 0);
    ctx.lineTo(-7, 0);
    ctx.strokeStyle = 'rgba(236,232,225,.36)';
    ctx.lineWidth = 1;
    ctx.stroke();

    statusText(ctx, labels.statusText, -18, 0, 'right', countLeftOp, labels.statusSize);

    let pulse = 1;
    if (!reduce && t >= 5.5 && t < 5.82) {
        pulse = t < 5.66
            ? 1 + 0.28 * inOutQuad((t - 5.5) / 0.16)
            : 1.28 - 0.28 * inOutQuad((t - 5.66) / 0.16);
    }
    ctx.globalAlpha = discAlpha;
    ctx.beginPath();
    ctx.arc(0, 0, 7 * pulse, 0, TAU);
    ctx.strokeStyle = FG;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (markerCoreOp > 0.001) {
        ctx.globalAlpha = discAlpha * markerCoreOp;
        ctx.beginPath();
        ctx.arc(0, 0, 3.4, 0, TAU);
        ctx.fillStyle = accent;
        ctx.fill();
    }
    ctx.restore();

    // node sumbu kiri
    ctx.globalAlpha = discAlpha;
    node(ctx, -405, 0);

    // label vertikal di dalam disc
    ctx._baseAlpha = discAlpha;

    let bottomOp = 0.55;
    if (t >= 4.8) bottomOp = 0.55 * clamp01((t - 4.8) / 0.3);
    else if (t >= 1.98) bottomOp = 0.55 * (1 - clamp01((t - 1.98) / 0.28));
    verticalLabel(ctx, labels.analysisComment, 13, 66, 11.5, 300, FG, bottomOp);

    verticalLabel(ctx, labels.verdictLabel, 13, -66, 11.5, 400, accent, clamp01((t - 5.0) / 0.4));

    // counter kanan di dalam disc
    const countRightOp = t < 0.35 ? 1
        : t < 0.53 ? 1 - clamp01((t - 0.35) / 0.18)
            : t < 2.05 ? 0
                : t < 2.23 ? clamp01((t - 2.05) / 0.18)
                    : 1;
    statusText(ctx, labels.statusText, 17, 0, 'left', countRightOp, labels.statusSize);

    ctx.restore(); // disc
    ctx.restore(); // root
}

/**
 * Animasi analisis bergaya orbita + fase bulan.
 * Satu siklus animasi = 8 detik (ANIMATION_SECONDS), digambar di satu
 * <canvas> 2D dengan satu loop rAF.
 *
 * Aturan waktu:
 * - `ready` = hasil analisis sudah tersedia.
 * - Belum `ready` dan sudah lewat 8 detik → animasi loop dari awal.
 * - `ready` sebelum 8 detik → boleh langsung tampilkan hasil (frame akhir).
 * - `ready` pas di akhir siklus → tampilkan hasil tanpa loop tambahan.
 */
export default function AnalysisView({ text, result, ready = true, done, onDone, onReset, t }) {
    const canvasRef = useRef(null);
    const onDoneRef = useRef(onDone);
    onDoneRef.current = onDone;
    const readyRef = useRef(ready);
    readyRef.current = ready;

    const bars = useMemo(() => buildBars(text), [text]);
    const verdictLabel = result.verdict === 'buzzer' ? t.verdictBuzzer : t.verdictNon;
    const redrawRef = useRef(null);
    const labelsRef = useRef(null);
    labelsRef.current = {
        analyzing: t.analyzing,
        analysisComment: t.analysisComment,
        analysisScore: t.analysisScore,
        analysisSteps: t.analysisSteps || [],
        verdictLabel,
    };

    useEffect(() => {
        const cv = canvasRef.current;
        if (!cv) return undefined;
        const ctx = cv.getContext('2d', { alpha: true, desynchronized: true });
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let W = 0;
        let H = 0;
        let dpr = 1;
        let raf = 0;
        let ended = false;
        let doneAt = 0;
        let lastColorT = 0;
        let staticLayer = null;
        let cacheDirty = true;
        const duration = ANIMATION_SECONDS;
        const cycleMs = duration * 1000;
        const finalColorT = result.verdict === 'buzzer' ? 1 : 0;
        let cycleStart = performance.now();
        let cycleIndex = 0;

        const resize = () => {
            const r = cv.getBoundingClientRect();
            W = Math.max(1, r.width);
            H = Math.max(1, r.height);
            dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            cv.width = Math.round(W * dpr);
            cv.height = Math.round(H * dpr);
            cacheDirty = true;
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(cv);

        // Layer statis hasil akhir (orbit, label, marker) di-cache sekali;
        // tiap frame hanya blit layer + gambar ulang 46 bar waveform.
        const buildStaticLayer = () => {
            const off = document.createElement('canvas');
            off.width = cv.width;
            off.height = cv.height;
            const octx = off.getContext('2d');
            render(
                octx, W, H, dpr, duration, bars, result,
                labelsAt(duration, true), lastColorT, reduce, false, 0, true,
            );
            staticLayer = off;
            cacheDirty = false;
        };

        const drawIdle = (now) => {
            if (cacheDirty || !staticLayer) buildStaticLayer();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, cv.width, cv.height);
            ctx.drawImage(staticLayer, 0, 0);

            const unit = (H * 1.3) / 1000;
            const barTime = TIMELINE_BASE_SECONDS + ((now - doneAt) / 1000) * TIME_SCALE;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.save();
            ctx.translate(W / 2, H / 2);
            ctx.scale(unit, unit);
            drawBars(ctx, bars, barTime, accentAt(lastColorT), 1, 1, false);
            ctx.restore();
        };

        const labelsAt = (time, final) => {
            const base = labelsRef.current;
            if (final) {
                return { ...base, statusText: base.verdictLabel, statusSize: 17 };
            }
            // saat proses tidak ada teks status apa pun, cukup animasi grafiknya
            return { ...base, statusText: '', statusSize: 12.5 };
        };

        const draw = (now) => {
            raf = 0;

            if (!ended) {
                // Hasil sudah siap → langsung tampilkan frame akhir (boleh < 8 dtk)
                if (readyRef.current) {
                    ended = true;
                    doneAt = now;
                    lastColorT = 0;
                    render(ctx, W, H, dpr, duration, bars, result, labelsAt(duration, true), 0, reduce, false, TIMELINE_BASE_SECONDS);
                    onDoneRef.current && onDoneRef.current();
                    raf = requestAnimationFrame(draw);
                    return;
                }

                // Belum siap → animasi berjalan; lewat 8 detik berarti loop
                let elapsedMs = now - cycleStart;
                if (elapsedMs >= cycleMs) {
                    const skipped = Math.floor(elapsedMs / cycleMs);
                    cycleStart += skipped * cycleMs;
                    cycleIndex += skipped;
                    elapsedMs = now - cycleStart;
                }
                const time = elapsedMs / 1000;
                render(ctx, W, H, dpr, time, bars, result, labelsAt(time, false), 0, reduce, cycleIndex === 0, time * TIME_SCALE);
                raf = requestAnimationFrame(draw);
                return;
            }

            // transisi aksen putih → merah untuk hasil Buzzer
            if (lastColorT < finalColorT) {
                const ct = clamp01((now - doneAt) / 500);
                lastColorT = ct;
                const barTime = TIMELINE_BASE_SECONDS + ((now - doneAt) / 1000) * TIME_SCALE;
                render(ctx, W, H, dpr, duration, bars, result, labelsAt(duration, true), ct, reduce, false, barTime);
                if (ct < 1 || !reduce) raf = requestAnimationFrame(draw);
                return;
            }

            // frame akhir: bar waveform tetap goyang pelan (kecuali reduced motion)
            if (reduce) return;
            drawIdle(now);
            raf = requestAnimationFrame(draw);
        };

        redrawRef.current = () => {
            if (!W || !H) return;
            cacheDirty = true;
            if (!ended || reduce) {
                render(ctx, W, H, dpr, duration, bars, result, labelsAt(duration, true), lastColorT, reduce, false, TIMELINE_BASE_SECONDS);
            } else if (!raf) {
                raf = requestAnimationFrame(draw);
            }
        };

        raf = requestAnimationFrame(draw);
        const onVisibility = () => {
            // tetap sinkron saat tab kembali terlihat
            if (document.hidden) {
                if (raf) cancelAnimationFrame(raf);
                raf = 0;
            } else if (!raf && !(ended && reduce)) {
                draw(performance.now());
            }
        };
        document.addEventListener('visibilitychange', onVisibility);

        return () => {
            redrawRef.current = null;
            staticLayer = null;
            if (raf) cancelAnimationFrame(raf);
            ro.disconnect();
            document.removeEventListener('visibilitychange', onVisibility);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // gambar ulang frame akhir saat bahasa diganti setelah hasil tampil
    useEffect(() => {
        if (done) redrawRef.current && redrawRef.current();
    }, [done, verdictLabel, t.analysisComment, t.analysisScore]);

    return (
        <div
            className={`analysis${done ? ' is-done' : ''}`}
            data-verdict={done ? result.verdict : 'scanning'}
        >
            <canvas ref={canvasRef} className="analysis-canvas" aria-hidden="true" />
            {done && (
                <div className="analysis-result">
                    <p className="analysis-verdict">
                        <span className="dot" aria-hidden="true" />
                        {result.verdict === 'buzzer' ? t.resultBuzzer : t.resultNon}
                    </p>
                    <button type="button" className="analysis-again" onClick={onReset}>
                        {t.analyzeAgain}
                    </button>
                </div>
            )}
        </div>
    );
}
