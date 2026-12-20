import { useEffect, useRef } from 'react';
import { animate } from 'motion';

const MARQUEE_TEXT = "DON'T TELL THE BUZZERS";

function About() {
    const sectionRef = useRef(null);
    const innerRef = useRef(null);
    const marqueeRef = useRef(null);
    const textRef = useRef(null);

    useEffect(() => {
        const section = sectionRef.current;
        const inner = innerRef.current;
        const marquee = marqueeRef.current;
        const text = textRef.current;
        if (!section || !inner || !marquee || !text) return undefined;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            marquee.style.display = 'none';
            return undefined;
        }

        // Tampilkan marquee di luar pojok kanan viewport sebelum animasi dimulai.
        marquee.style.display = 'block';
        text.style.transform = `translate3d(${window.innerWidth}px, 0, 0)`;

        const controls = [];
        let cancelled = false;
        let played = false;

        const run = () => {
            const w = marquee.offsetWidth;
            const tw = text.offsetWidth;
            const V = 1500; // px/s kecepatan normal
            const SLOW = 0.2; // faktor kecepatan di zona tengah
            const half = Math.max(60, w * 0.075);
            const xc = (w - tw) / 2;
            const a = Math.min(w, xc + half);
            const b = Math.max(-tw, xc - half);
            const d1 = w - a;
            const d2 = a - b;
            const d3 = b + tw;
            const t1 = Math.max(0.08, d1 / V);
            const t2 = Math.max(0.3, d2 / (V * SLOW));
            const t3 = Math.max(0.08, d3 / V);
            const total = t1 + t2 + t3;

            inner.style.willChange = 'filter, opacity';
            inner.style.transform = 'translateZ(0)';
            text.style.willChange = 'transform';

            const finish = () => {
                if (cancelled) return;
                marquee.style.display = 'none';
                text.style.transform = '';
                text.style.willChange = '';
                inner.style.filter = '';
                inner.style.opacity = '';
                inner.style.willChange = '';
                inner.style.transform = '';
            };

            // Blur + redup konten.
            controls.push(animate(inner,
                { filter: ['blur(0px)', 'blur(8px)'], opacity: [1, 0.4] },
                { duration: 0.4, ease: [0.22, 1, 0.36, 1] }));

            // Marquee: cepat → melambat di tengah → cepat lagi → keluar kiri.
            controls.push(animate(text, { x: [w, a, b, -tw] }, {
                duration: total,
                times: [0, t1 / total, (t1 + t2) / total, 1],
                ease: [[0.2, 0.4, 0.7, 0.96], 'linear', [0.3, 0.04, 0.8, 0.6]],
                delay: 0.15,
                onComplete: () => {
                    if (cancelled) return;
                    controls.push(animate(inner,
                        { filter: ['blur(8px)', 'blur(0px)'], opacity: [0.4, 1] },
                        { duration: 0.5, ease: [0.22, 1, 0.36, 1], onComplete: finish }));
                },
            }));
        };

        const observer = new IntersectionObserver((entries) => {
            if (played || cancelled || !entries.some((entry) => entry.isIntersecting)) return;
            played = true;
            observer.disconnect();
            run();
        }, { threshold: 0.35 });

        observer.observe(section);

        return () => {
            cancelled = true;
            observer.disconnect();
            controls.forEach((c) => c.stop());
        };
    }, []);

    return (
        <section className="page about" ref={sectionRef}>
            <div className="about-inner" ref={innerRef}>
                <h1>About Buzzer Tracker</h1>
                <p className="lede">Look beyond the noise. Understand the patterns.</p>
                <p>Buzzer Tracker is a platform designed to help users examine social media activity and identify potential patterns of coordinated behavior through structured, evidence-based analysis.</p>
                <p>In an increasingly crowded digital environment, distinguishing organic conversations from potentially coordinated activity can be challenging. Similar messages, repeated narratives, and unusual interaction patterns may raise questions that are difficult to investigate through manual observation alone.</p>
                <p>Buzzer Tracker aims to make this process more structured by examining observable patterns across submitted social media content, including comments, posts, and publicly available profile information.</p>
                <p>Rather than making assumptions or accusations, the platform provides analytical insights supported by extracted data, relevant evidence, and confidence levels.</p>
                <p>Our goal is simple: to help people understand what is happening behind social media conversations, without jumping to conclusions.</p>
            </div>
            <div className="about-marquee" aria-hidden="true" ref={marqueeRef}>
                <span ref={textRef}>{MARQUEE_TEXT}</span>
            </div>
        </section>
    );
}


export default About;
