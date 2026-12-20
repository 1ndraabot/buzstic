import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import HandField from '../components/HandField';
import AnalysisView from '../components/AnalysisView';
import Intro from '../components/Intro';
import AnalysisDetail from '../components/AnalysisDetail';
import { useLang } from '../i18n';
import { scoreComment, ANIMATION_SECONDS } from '../lib/analysis';
import { supabase } from '../lib/supabase';

// Simulasi hasil analisis butuh waktu (di produksi nanti datang dari backend).
// Dipasang sedikit sebelum siklus 8 detik berakhir supaya hasil muncul mulus
// di akhir siklus pertama.
const SIMULATED_ANALYSIS_MS = ANIMATION_SECONDS * 1000 - 100;

const STEPS = [
    {
        num: '01.', title: 'Submit Your Source',
        text: 'Provide a post URL, profile URL, screenshot, or copied comments to start an analysis. Each submission is recorded with its source type, so every later step can be traced back to what you provided.',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
                <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
            </svg>
        ),
    },
    {
        num: '02.', title: 'Extract & Verify',
        text: 'Review the extracted content and correct any information that may be inaccurate. Text read from screenshots or pages can contain errors, so check the captured post, author, and timestamps before the analysis continues.',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
            </svg>
        ),
    },
    {
        num: '03.', title: 'Analyze Patterns',
        text: 'Examine text similarities, timing, and other observable patterns within the submitted data. The system only compares what is visible in your sources and does not access private accounts.',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19V9M10 19V5M16 19v-6M22 19H2" />
            </svg>
        ),
    },
    {
        num: '04.', title: 'Explore Results',
        text: 'Get an evidence-based summary, confidence level, and supporting findings. Each finding links back to the source data it came from, and the summary separates what was observed from what the system concluded.',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            </svg>
        ),
    },
];

function Home() {
    const { t } = useLang();
    const [dispersed, setDispersed] = useState(false);
    const [mode, setMode] = useState('link');
    const [localError, setLocalError] = useState('');
    const [analysis, setAnalysis] = useState(null);
    const [analysisDone, setAnalysisDone] = useState(false);
    const [url, setUrl] = useState('');
    const [content, setContent] = useState('');

    // Simulasi "analisis selesai": tandai hasil siap setelah waktunya.
    // Kalau nanti hasil dari backend lebih lama dari 8 detik, biarkan `ready`
    // tetap false — animasi akan loop sendiri sampai hasil siap.
    useEffect(() => {
        if (!analysis || analysis.ready) return undefined;
        const timer = setTimeout(() => {
            setAnalysis((prev) => (prev && !prev.ready ? { ...prev, ready: true } : prev));
        }, SIMULATED_ANALYSIS_MS);
        return () => clearTimeout(timer);
    }, [analysis?.id, analysis?.ready]);

    // Link mode: auto-reset seperti semula. Mode komentar tidak di-reset otomatis
    // karena hasil analisis tetap tampil sampai pengguna menekan "Analisis lagi".
    useEffect(() => {
        if (!dispersed || analysis) return undefined;
        const timer = setTimeout(() => {
            setDispersed(false);
            setLocalError('');
            setUrl('');
            setContent('');
        }, 3600);
        return () => clearTimeout(timer);
    }, [dispersed, analysis]);

    function switchMode(next) {
        if (next === mode) return;
        setMode(next);
        setLocalError('');
    }

    async function submit(e) {
        e.preventDefault();

        if (mode === 'link') {
            let valid = false;
            try {
                const u = new URL(url.trim());
                valid = u.protocol === 'https:' || u.protocol === 'http:';
            } catch (_) {}
            if (!valid) {
                setLocalError(t.invalid);
                return;
            }
        } else if (!content.trim()) {
            setLocalError(t.emptyComment);
            return;
        }

        setLocalError('');
        setDispersed(true);

        if (mode === 'comment') {
            setAnalysisDone(false);
            setAnalysis({
                id: Date.now(),
                text: content.trim(),
                result: scoreComment(content),
                ready: false,
            });
            // Sama seperti versi Laravel: komentar disimpan dengan input_type 'comment'.
            // TODO: ekstraksi dan analisis komentar belum diimplementasikan (status tetap 'queued').
            const { error } = supabase
                ? await supabase.from('sources').insert({
                    url: '',
                    content: content.trim(),
                    input_type: 'comment',
                    status: 'queued',
                })
                : { error: null };
            if (error) console.error('Gagal menyimpan komentar:', error);
            return;
        }

        // TODO: ekstraksi metadata dan analisis pola (lihat AnalyzeSource di versi Laravel).
        // Tahap ini belum diimplementasikan; baris cukup masuk dengan status 'queued'.
        const { error } = supabase
            ? await supabase.from('sources').insert({
                url: url.trim(),
                input_type: 'post_url',
                status: 'queued',
            })
            : { error: null };

        if (error) {
            console.error('Gagal menyimpan tautan:', error);
            setDispersed(false);
            setLocalError(t.submitError);
        }
    }

    function resetAnalysis() {
        setAnalysis(null);
        setAnalysisDone(false);
        setDispersed(false);
        setLocalError('');
        setUrl('');
        setContent('');
    }

    const message = localError
        || (dispersed ? (mode === 'link' ? t.received : t.receivedComment) : '')
        || (mode === 'comment' ? t.commentHint : '');
    const isError = Boolean(localError);

    return (
        <>
            <Intro />

            <section className="home-top">
                <HandField dispersed={dispersed} paused={Boolean(analysis)} />
                {analysis ? (
                    <AnalysisView
                        key={analysis.id}
                        text={analysis.text}
                        result={analysis.result}
                        ready={analysis.ready}
                        done={analysisDone}
                        onDone={() => setAnalysisDone(true)}
                        onReset={resetAnalysis}
                        t={t}
                    />
                ) : (
                <div className="hpanel">
                    <form id="f" className={mode === 'comment' ? 'is-comment' : ''} onSubmit={submit} noValidate hidden={dispersed}>
                        {mode === 'link' ? (
                            <input
                                id="url"
                                type="text"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder={t.placeholderLink}
                                aria-label={t.modeLink}
                                autoComplete="off"
                            />
                        ) : (
                            <textarea
                                id="content"
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                onKeyDown={(e) => {
                                    // Enter = langsung analisis, Shift+Enter = baris baru
                                    if (e.key !== 'Enter' || e.shiftKey) return;
                                    if (e.nativeEvent?.isComposing || e.keyCode === 229) return;
                                    e.preventDefault();
                                    e.currentTarget.form?.requestSubmit();
                                }}
                                placeholder={t.placeholderComment}
                                aria-label={t.modeComment}
                                rows={4}
                            />
                        )}
                        <button type="submit" aria-label="Kirim">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M5 12h14M13 6l6 6-6 6" />
                            </svg>
                        </button>
                    </form>
                    <div className="mode" role="tablist" aria-label={t.modeLabel} hidden={dispersed}>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === 'link'}
                            className={mode === 'link' ? 'on' : ''}
                            onClick={() => switchMode('link')}
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
                                <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
                            </svg>
                            <span>{t.modeLink}</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === 'comment'}
                            className={mode === 'comment' ? 'on' : ''}
                            onClick={() => switchMode('comment')}
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                            </svg>
                            <span>{t.modeComment}</span>
                        </button>
                    </div>
                    <p className={`msg${isError ? ' err' : ''}`} id="msg">{message}</p>
                </div>
                )}
            </section>

            {analysis && analysisDone && (
                <AnalysisDetail result={analysis.result} />
            )}

            <section className="how">
                <div className="how-head">
                    <h2>How It Works</h2>
                    <p>From submitted content to meaningful insights. Understand how Buzzer Tracker processes and analyzes social media activity.</p>
                </div>
                <ol className="steps">
                    {STEPS.map((s) => (
                        <li className="step" key={s.num}>
                            <span className="num">{s.num}</span>
                            <div className="icon">{s.icon}</div>
                            <h3>{s.title}</h3>
                            <p>{s.text}</p>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="home-desc">
                <h1>Buzzer</h1>
                <p>{t.tagline}</p>
                <div>
                    <Link className="btn" to="/docs/analysis">{t.cta1}</Link>
                    <Link className="btn ghost" to="/docs/metadata">{t.cta2}</Link>
                </div>
            </section>
        </>
    );
}

export default Home;
