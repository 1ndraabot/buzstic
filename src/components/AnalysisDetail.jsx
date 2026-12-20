import { VERDICT_THRESHOLD } from '../lib/analysis';
import { useLang } from '../i18n';

export default function AnalysisDetail({ result }) {
    const { t } = useLang();
    const breakdown = result.breakdown || [];
    const top = breakdown.reduce((best, item) => (item.points > best.points ? item : best), breakdown[0]);
    const isBuzzer = result.verdict === 'buzzer';
    const confidenceLabel = {
        high: t.confidenceHigh,
        medium: t.confidenceMedium,
        low: t.confidenceLow,
    }[result.confidenceLevel] || t.confidenceLow;

    return (
        <section className="adetail" aria-labelledby="adetail-title">
            <div className="adetail-head">
                <h2 id="adetail-title">Analyze detail</h2>
                <p>{t.detailIntro}</p>
            </div>

            <div className="adetail-metrics">
                <div className="adetail-metric">
                    <span>{t.detailScore}</span>
                    <strong>{result.score}<small>/100</small></strong>
                    <p>{t.detailScoreSub}</p>
                </div>
                <div className="adetail-metric">
                    <span>{t.detailThreshold}</span>
                    <strong>{isBuzzer ? `≥ ${VERDICT_THRESHOLD} → Buzzer` : `< ${VERDICT_THRESHOLD} → Non-buzzer`}</strong>
                    <p>{isBuzzer ? t.detailThresholdSubBuzzer : t.detailThresholdSubNon}</p>
                </div>
                <div className="adetail-metric">
                    <span>{t.detailConfidence}</span>
                    <strong>{confidenceLabel}</strong>
                    <p>{t.detailConfidenceSub}</p>
                </div>
                {top && (
                    <div className="adetail-metric">
                        <span>{t.detailTop}</span>
                        <strong>{t.detailComponents[breakdown.indexOf(top)]}</strong>
                        <p>{top.points}/{top.max} {t.detailPoints} · {top.value}% {t.detailSignal}</p>
                    </div>
                )}
            </div>

            <div className="adetail-body">
                <div className="adetail-breakdown">
                    <h3>{t.detailBreakdownTitle}</h3>
                    <ul>
                        {breakdown.map((item, i) => (
                            <li key={item.key}>
                                <div className="adetail-row-head">
                                    <strong>{t.detailComponents[i]}</strong>
                                    <span>{item.points}/{item.max} {t.detailPoints}</span>
                                </div>
                                <div className="adetail-bar" aria-hidden="true">
                                    <i style={{ width: `${item.value}%` }} />
                                </div>
                                <p>{t.detailWeight} {item.max}% · {t.detailSignal} {item.value}%</p>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="adetail-summary">
                    <h3>{t.detailSummaryTitle}</h3>
                    <ul>
                        {t.detailBullets.map((line) => (
                            <li key={line}>{line}</li>
                        ))}
                    </ul>
                </div>
            </div>

            <p className="adetail-note">{t.detailNote}</p>
        </section>
    );
}
