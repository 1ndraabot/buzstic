// Simulasi analisis komentar untuk testing.
// Nanti skor ini diganti dengan hasil analisis dari data yang di-scrape.

// Satu siklus animasi = 8 detik. Kalau analisis belum selesai setelah 8 detik,
// animasi mengulang dari awal; kalau selesai lebih cepat, hasil boleh langsung tampil.
export const ANIMATION_SECONDS = 8;
export const VERDICT_THRESHOLD = 50;

const BUZZER_WORDS = ['bagus'];
const NON_BUZZER_WORDS = ['jelek'];

// Bobot tiap komponen (total 100) dan porsi kontribusi ke skor indikasi.
const COMPONENTS = [
    { key: 'text', max: 40, share: 42.5 },
    { key: 'time', max: 20, share: 20 },
    { key: 'accounts', max: 15, share: 15 },
    { key: 'interaction', max: 15, share: 14 },
    { key: 'stance', max: 10, share: 8.5 },
];

function buildBreakdown(score) {
    const raw = COMPONENTS.map((c) => {
        const exact = (score * c.share) / 100;
        const points = Math.round(exact);
        return { ...c, points, error: exact - points };
    });

    // Pastikan total poin komponen tepat sama dengan skor indikasi.
    let total = raw.reduce((sum, c) => sum + c.points, 0);
    while (total !== score) {
        const dir = total < score ? 1 : -1;
        let pick = null;
        for (const c of raw) {
            const next = c.points + dir;
            if (next < 0 || next > c.max) continue;
            if (!pick) {
                pick = c;
                continue;
            }
            // kurangi / tambah dari komponen dengan galat pembulatan paling besar
            if (dir > 0 ? c.error < pick.error : c.error > pick.error) pick = c;
        }
        if (!pick) break;
        pick.points += dir;
        total += dir;
    }

    return raw.map(({ key, points, max }) => ({
        key,
        points,
        max,
        value: Math.round((points / max) * 100),
    }));
}

function confidenceLevel(confidence) {
    if (confidence >= 80) return 'high';
    if (confidence >= 65) return 'medium';
    return 'low';
}

export function scoreComment(text) {
    const s = String(text || '').toLowerCase();
    let score = 50; // fallback netral

    if (BUZZER_WORDS.some((w) => s.includes(w))) score = 80;
    if (NON_BUZZER_WORDS.some((w) => s.includes(w))) score = 30;

    return toVerdict(score);
}

// Skor 0–100 = kecenderungan buzzer.
// >= 50 → tampil apa adanya sebagai Buzzer; < 50 → 100 - skor sebagai Non-buzzer.
export function toVerdict(score) {
    const buzzerScore = Math.max(0, Math.min(100, Math.round(score)));
    const isBuzzer = buzzerScore >= VERDICT_THRESHOLD;
    const confidence = isBuzzer ? buzzerScore : 100 - buzzerScore;

    return {
        score: buzzerScore,
        verdict: isBuzzer ? 'buzzer' : 'non-buzzer',
        confidence,
        confidenceLevel: confidenceLevel(confidence),
        breakdown: buildBreakdown(buzzerScore),
    };
}
