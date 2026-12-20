import { useEffect, useState } from 'react';
import { gsap } from 'gsap';

// Intro "02" hanya berjalan sekali per pemuatan halaman penuh.
let introPlayed = false;

export default function Intro() {
    const [show] = useState(() => !introPlayed);

    useEffect(() => {
        if (introPlayed) return undefined;
        introPlayed = true;

        const intro = document.getElementById('intro');
        const stage = document.getElementById('istage');
        const a = stage.querySelector('.ia');
        const b = stage.querySelector('.ib');
        const edge = document.getElementById('iedge');
        const cnt = document.getElementById('icnt');
        const icount = document.getElementById('icount');
        const ilabel = document.getElementById('ilabel');
        const form = document.getElementById('f');
        const btn = form.querySelector('button');
        const inp = document.getElementById('url');
        // 10px = jarak tombol dari tepi kanan field saat diam (right:10px).

        const fs = parseFloat(getComputedStyle(stage).fontSize);
        const d = fs * 0.08;
        const c = { v: 0 };
        const fW = form.offsetWidth;
        const fBw = btn.offsetWidth;
        const fTravel = fW - fBw - 20;
        const pr = { p: 0 };

        gsap.set(edge, { scaleX: 0 });
        gsap.set('.home-desc, .how, .foot', { opacity: 0 });
        gsap.set(btn, { x: -fTravel, opacity: 0 });
        gsap.set(inp, { clipPath: `inset(0px ${fTravel}px 0px 0px round 999px)`, opacity: 0 });
        inp.style.setProperty('--ph', '0');

        const tl = gsap.timeline({
            defaults: { ease: 'power3.out' },
            onComplete: () => {
                intro.style.display = 'none';
                icount.style.display = 'none';
                ilabel.style.display = 'none';
            },
        });

        tl.fromTo(stage,
            { opacity: 0, scale: 1.15, filter: 'blur(12px)' },
            { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out', clearProps: 'filter' });
        tl.to(c, {
            v: 100, duration: 1.6, ease: 'power2.inOut',
            onUpdate: () => { cnt.textContent = String(Math.round(c.v)).padStart(3, '0'); },
        }, 0);
        tl.to(edge, { scaleX: 1, duration: 0.55, ease: 'power2.inOut' }, 0.35);
        tl.to(a, { x: d, y: -d, rotation: 4, duration: 0.9, ease: 'expo.out' }, 0.9);
        tl.to(b, { x: -d, y: d, rotation: -4, duration: 0.9, ease: 'expo.out' }, 0.9);
        tl.to(edge, { opacity: 0, duration: 0.4, ease: 'power2.out' }, 1.1);
        tl.to([icount, ilabel], { opacity: 0, duration: 0.3 }, 1.65);
        // Keluar dengan autoAlpha (visibility:hidden di akhir) + skala lebih kecil supaya
        // layer raksasa "02" tidak ikut dikomposisi saat overlay mulai meluncur.
        tl.to(stage, { scale: 1.55, duration: 0.45, ease: 'power2.in' }, 1.65);
        tl.to(a, { x: fs * 0.9, y: -fs * 0.9, rotation: 3, autoAlpha: 0, duration: 0.4, ease: 'power2.inOut' }, 1.65);
        tl.to(b, { x: -fs * 0.9, y: fs * 0.9, rotation: -3, autoAlpha: 0, duration: 0.4, ease: 'power2.inOut' }, 1.65);
        tl.to(intro, {
            yPercent: -100, duration: 0.7, ease: 'expo.inOut',
            onComplete: () => {
                intro.style.display = 'none';
                gsap.set(intro, { clearProps: 'transform' });
            },
        }, 1.95);
        // Mulai bareng saat overlay "02" mulai meluncur, durasi lebih singkat, supaya
        // tidak menumpuk dengan exit "02" dan tidak ada jeda panjang sebelum konten.
        const HAND_T = 1.95;
        const HAND_D = 1.3;
        const REVEAL_T = HAND_T + HAND_D * 0.8;
        tl.fromTo('.home-top canvas', { y: () => window.innerHeight },
            { y: 0, duration: HAND_D, ease: 'power3.out', clearProps: 'transform' }, HAND_T);
        tl.to('.home-desc, .how, .foot', { opacity: 1, duration: 0.6, ease: 'power2.out' }, REVEAL_T);

        tl.to(pr, {
            p: 1, duration: 0.7, ease: 'power2.inOut',
            onUpdate: () => {
                const bx = -fTravel * (1 - pr.p);
                // Tepi kanan field = tepi kanan tombol + 10px, jadi kapsul selalu
                // membungkus panah dengan margin yang sama seperti kondisi akhir.
                const rightInset = Math.max(0, -bx);
                gsap.set(btn, { x: bx });
                gsap.set(inp, {
                    clipPath: `inset(0px ${rightInset}px 0px 0px round 999px)`,
                    opacity: 1,
                });
                // Placeholder baru muncul setelah field cukup lebar.
                inp.style.setProperty('--ph', Math.min(1, Math.max(0, (pr.p - 0.55) / 0.35)).toFixed(3));
            },
            onComplete: () => {
                gsap.set(inp, { clipPath: 'none', opacity: 1 });
                gsap.set(btn, { x: 0 });
                inp.style.removeProperty('--ph');
            },
        }, REVEAL_T);
        tl.to(btn, { opacity: 1, duration: 0.2, ease: 'none' }, REVEAL_T);
        tl.fromTo('.nav', { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }, REVEAL_T);
        tl.fromTo('.hpanel .mode', { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }, REVEAL_T);

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) tl.timeScale(4);
    }, []);

    if (!show) return null;

    return (
        <>
            <div className="intro" id="intro" aria-hidden="true">
                <div className="istage" id="istage">
                    <span className="ihalf ia">02</span>
                    <span className="ihalf ib">02</span>
                    <div className="iblade"><div className="iedge" id="iedge" /></div>
                </div>
            </div>
            <div className="icount" id="icount">LOADING <span id="icnt">000</span></div>
            <div className="ilabel" id="ilabel">Est. 2026</div>
        </>
    );
}
