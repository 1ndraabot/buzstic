import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../i18n';

export default function Navbar() {
    const { lang, setLang, t } = useLang();
    const { pathname: url } = useLocation();
    const is = (prefix) => url.startsWith(prefix);

    return (
        <header className="nav">
            <Link to="/" className="brand">Buzzer</Link>
            <nav className="links">
                <Link to="/" className={url === '/' ? 'on' : ''}>{t.home}</Link>
                <Link to="/docs/analysis" className={is('/docs') ? 'on' : ''}>{t.docs}</Link>
                <Link to="/about" className={is('/about') ? 'on' : ''}>{t.about}</Link>
            </nav>
            <div className="lang">
                {['en', 'id'].map((code) => (
                    <button key={code} className={lang === code ? 'on' : ''} onClick={() => setLang(code)}>
                        {code.toUpperCase()}
                    </button>
                ))}
            </div>
        </header>
    );
}
