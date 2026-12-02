import { Link } from 'react-router-dom';
import { Mail, MapPin, Compass } from 'lucide-react';

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="grid-3" style={{ marginBottom: '2rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
              <Compass size={22} color="var(--color-vibrant-emerald)" />
              <strong style={{ fontSize: '1.1rem' }}>MENGED (መንገድ)</strong>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Centralized opportunity discovery and career management platform empowering Ethiopian
              university students and graduates.
            </p>
          </div>

          <div>
            <h4 style={{ marginBottom: '0.65rem' }}>Quick Links</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              <Link to="/opportunities">Discover Opportunities</Link>
              <Link to="/register">Create Student Account</Link>
              <Link to="/login">Sign In</Link>
              <Link to="/admin/login">Administrator Portal</Link>
            </div>
          </div>

          <div>
            <h4 style={{ marginBottom: '0.65rem' }}>Contact & Support</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Mail size={15} /> contact@menged.et
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <MapPin size={15} /> Addis Ababa, Ethiopia
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid var(--card-border)',
            paddingTop: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            fontSize: '0.84rem',
            color: 'var(--text-muted)',
          }}
        >
          <span>© {new Date().getFullYear()} Menged (መንገድ) · Codveda Full-Stack Internship Level 2</span>
          <span>Discover · Evaluate · Prepare · Apply · Track · Grow</span>
        </div>
      </div>
    </footer>
  );
}
