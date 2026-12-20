import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import docs from '../data/docs.json';

// HTML dokumentasi diambil dari buzzer-site.html agar tampilannya sama persis.
// Klik tautan internal diarahkan lewat React Router supaya intro tidak diputar ulang.
export default function Docs() {
    const { slug = 'analysis' } = useParams();
    const ref = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        const el = ref.current;
        const onClick = (e) => {
            const a = e.target.closest('a');
            const href = a && a.getAttribute('href');
            if (href && href.startsWith('/')) {
                e.preventDefault();
                navigate(href);
            }
        };
        el.addEventListener('click', onClick);
        return () => el.removeEventListener('click', onClick);
    }, [navigate]);

    const page = Object.hasOwn(docs, slug) ? docs[slug] : docs.analysis;
    return <div ref={ref} dangerouslySetInnerHTML={{ __html: page.html }} />;
}
