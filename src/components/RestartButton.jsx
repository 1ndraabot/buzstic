import { useLang } from '../i18n';

export default function RestartButton() {
    const { t } = useLang();
    return (
        <button className="restart" onClick={() => window.location.assign('/')}>
            {t.restart}
        </button>
    );
}
