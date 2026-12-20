import { Link } from 'react-router-dom';
import { useLang } from '../i18n';

export default function Footer() {
    const { t } = useLang();

    return (
        <footer className="foot">
            <div className="foot-in">
                <span className="foot-brand">Buzzer</span>
                <nav className="foot-links">
                    <Link to="/">{t.home}</Link>
                    <Link to="/docs/analysis">{t.docs}</Link>
                    <Link to="/about">{t.about}</Link>
                </nav>
                <span className="foot-copy">&copy; 2026 Buzzer</span>
            </div>
        </footer>
    );
}
