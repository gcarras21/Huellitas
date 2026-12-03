'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import {
  LayoutDashboard, Dog, ClipboardList, Home, HeartPulse, Calendar,
  BarChart2, FileText, Settings, HelpCircle, Send, LogOut, Users, X,
  Bot, Globe, Sparkles, Menu
} from 'lucide-react';
import NotificationBell from '@/components/NotificationBell';
import {
  DEFAULT_DOG_IMAGE,
  formatDogAge,
  handleDogImageError,
  sanitizeAndFormatChatText,
} from '@/lib/formatters';

export default function InternalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [aiDogs, setAiDogs] = useState<any[]>([]);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [currentUser, setCurrentUser] = useState({
    name: 'Usuario',
    role: 'Staff',
    initials: 'U',
  });

  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([
    { role: 'ai', text: '¡Hola! Soy Huellitas AI para el equipo. Puedo ayudarte con recomendaciones de perritos disponibles según el perfil de un adoptante.' }
  ]);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    if (typeof window !== 'undefined') {
      sessionStorage.clear();
    }
    router.push('/login');
  };

  const handleAiSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aiInput.trim() || isAiLoading) return;
    const userText = aiInput.trim();
    const historyPayload = aiMessages.map((m) => ({
      role: m.role === 'ai' ? 'assistant' : 'user',
      content: m.text,
    }));
    setAiInput('');
    setAiMessages(prev => [...prev, { role: 'user', text: userText }]);
    setIsAiLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText, history: historyPayload }),
      });
      const data = await res.json();
      if (data.reply) {
        setAiMessages(prev => [...prev, { role: 'ai', text: data.reply }]);
      } else {
        setAiMessages(prev => [...prev, { role: 'ai', text: 'No pude obtener una respuesta en este momento.' }]);
      }
    } catch {
      setAiMessages(prev => [...prev, { role: 'ai', text: 'Ups, ocurrió un error conectando con el servicio de IA.' }]);
    }
    setIsAiLoading(false);
  };

  const renderAiInternalMessage = (content: string) => {
    const parts = content.split(/(\[\s*DOG_CARD:\s*[^\]]+?\s*\])/gi);
    return parts.map((part, index) => {
      const match = part.match(/^\[\s*DOG_CARD:\s*([^\]]+?)\s*\]$/i);
      if (match) {
        const rawDogName = match[1].trim().replace(/[.,;:!]+$/, '').toLowerCase();
        const dog = aiDogs.find(d => {
          const dName = (d.name || '').trim().toLowerCase();
          return dName === rawDogName || dName.includes(rawDogName) || rawDogName.includes(dName);
        });

        if (dog) {
          return (
            <div key={index} style={{
              marginTop: '10px',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              overflow: 'hidden',
              backgroundColor: 'white',
              maxWidth: '220px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
            }}>
              <img
                src={dog.photo_url || DEFAULT_DOG_IMAGE}
                alt={dog.name}
                onError={handleDogImageError}
                style={{ width: '100%', height: '120px', objectFit: 'cover', objectPosition: 'center 20%' }}
              />
              <div style={{ padding: '8px', textAlign: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1e293b' }}>{dog.name.trim()}</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '6px' }}>{dog.breed || 'Mestizo'}</div>
                <Link
                  href={`/perros?q=${encodeURIComponent(dog.name.trim())}`}
                  onClick={() => setIsAiOpen(false)}
                  style={{
                    display: 'block',
                    backgroundColor: 'var(--primary-orange-light)',
                    color: 'var(--primary-orange)',
                    textDecoration: 'none',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    fontWeight: 600,
                    fontSize: '0.75rem'
                  }}
                >
                  Ver en catálogo
                </Link>
              </div>
            </div>
          );
        }
        return null;
      }

      if (!part) return null;

      return (
        <span
          key={index}
          dangerouslySetInnerHTML={{
            __html: sanitizeAndFormatChatText(part)
          }}
        />
      );
    });
  };

  useEffect(() => {
    const loadProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }

      const { data } = await supabase
        .from('profiles')
        .select('role, full_name')
        .eq('id', session.user.id)
        .single();

      const staffRoles = ['admin', 'supervisor', 'staff', 'employee'];
      if (!data || !staffRoles.includes(data.role)) {
        router.push('/mi-cuenta');
        return;
      }

      const roleLabels: Record<string, string> = {
        admin: 'Administrador',
        supervisor: 'Supervisor',
        staff: 'Staff Operativo',
        employee: 'Personal Staff',
      };
      const name = data.full_name || session.user.email?.split('@')[0] || 'Usuario';
      const initials = name
        .split(' ')
        .filter(Boolean)
        .map((n: string) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase() || 'U';

      setCurrentUser({
        name,
        role: roleLabels[data.role] || 'Staff',
        initials,
      });
      setAuthReady(true);
    };

    loadProfile();

    const onProfileUpdated = () => loadProfile();
    window.addEventListener('huellitas:profile-updated', onProfileUpdated);

    supabase.from('dogs').select('*').eq('is_adopted', false).then(({ data }) => {
      if (data) setAiDogs(data);
    });

    return () => {
      window.removeEventListener('huellitas:profile-updated', onProfileUpdated);
    };
  }, [router]);

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { name: 'Perros', icon: Dog, href: '/perros' },
    { name: 'Solicitudes', icon: ClipboardList, href: '/solicitudes' },
    { name: 'Hogares Temporales', icon: Home, href: '/foster' },
    { name: 'Salud', icon: HeartPulse, href: '/health' },
    { name: 'Seguimiento', icon: FileText, href: '/seguimiento' },
    { name: 'Eventos', icon: Calendar, href: '/events' },
    { name: 'Reportes', icon: BarChart2, href: '/reports' },
    { name: 'Personal', icon: Users, href: '/usuarios' },
    { name: 'Métricas IA', icon: Sparkles, href: '/ai-metrics' },
  ];

  const currentSectionName =
    pathname === '/settings'
      ? 'Configuración'
      : navItems.find(i => i.href === pathname)?.name || 'Dashboard';

  if (!authReady) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-color)', color: 'var(--text-muted)', gap: '0.75rem', fontWeight: 600 }}>
        <Dog size={28} color="var(--primary-orange)" />
        <span>Cargando panel de la fundación...</span>
      </div>
    );
  }

  return (
    <div className="master-layout">
      {/* --- MOBILE TOP BAR --- */}
      <div className="mobile-top-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            aria-label="Abrir menú"
            onClick={() => setIsMobileMenuOpen(true)}
            style={{ background: 'none', border: 'none', color: 'var(--text-dark)', display: 'flex', cursor: 'pointer', padding: '4px' }}
          >
            <Menu size={24} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Dog size={22} color="var(--primary-orange)" />
            <span>Huellitas</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <NotificationBell />
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="mobile-overlay" onClick={closeMobileMenu}></div>
      )}

      {/* --- SIDEBAR --- */}
      <aside className={`sidebar ${isMobileMenuOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div className="brand" style={{ marginBottom: 0 }}>
            <Dog size={28} color="var(--primary-orange)" />
            <div>
              <span>Huellitas</span> AI
              <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', fontWeight: 400 }}>Plataforma de Rescate</div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Cerrar menú"
            className="mobile-close-sidebar"
            onClick={closeMobileMenu}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="nav-links">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (pathname === '/' && item.href === '/dashboard');
            return (
              <Link key={item.name} href={item.href} onClick={closeMobileMenu} className={`nav-item ${isActive ? 'active' : ''}`}>
                <item.icon size={18} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div style={{ marginTop: '1.5rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.4rem', padding: '0 1rem' }}>
            Cambiar de Portal
          </div>
          <Link href="/" onClick={closeMobileMenu} className="nav-item" style={{ color: '#10b981', fontWeight: 600 }}>
            <Globe size={18} /> Portal Público
          </Link>
          <Link href="/mi-cuenta" onClick={closeMobileMenu} className="nav-item" style={{ color: 'var(--primary-orange)', fontWeight: 600 }}>
            <Users size={18} /> Portal de Adoptante
          </Link>
          <Link
            href="/settings"
            onClick={closeMobileMenu}
            className={`nav-item ${pathname === '/settings' ? 'active' : ''}`}
            style={{ marginTop: '0.75rem' }}
          >
            <Settings size={18} /> Configuración
          </Link>
          <button
            type="button"
            onClick={() => { closeMobileMenu(); setIsHelpOpen(true); }}
            className="nav-item"
            style={{ width: '100%', background: 'transparent', border: 'none', textAlign: 'left', fontFamily: 'inherit', fontSize: 'inherit' }}
          >
            <HelpCircle size={18} /> ¿Necesitas ayuda?
          </button>
        </div>

        <div className="user-profile" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary-orange-light)',
              color: 'var(--primary-orange)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.9rem',
              border: '2px solid #fed7aa',
              flexShrink: 0,
            }}>
              {currentUser.initials}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{currentUser.name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{currentUser.role}</div>
            </div>
          </div>
          <button type="button" onClick={handleLogout} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px', flexShrink: 0 }} title="Cerrar Sesión">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* --- MAIN DASHBOARD CONTENT --- */}
      <main className="main-content">
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '1rem',
            marginBottom: '1.5rem',
            borderBottom: '1px solid var(--border-color)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Panel Staff &gt;</span>
            <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-dark)' }}>
              {currentSectionName}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div className="tool-badge" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: 'var(--text-muted)', backgroundColor: '#fff', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: '8px' }}>
              <Calendar size={14} color="var(--primary-orange)" />
              <span style={{ textTransform: 'capitalize' }}>
                {new Date().toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </div>

            <div className="desktop-only-bell">
              <NotificationBell />
            </div>

            <button
              type="button"
              onClick={() => setIsAiOpen(!isAiOpen)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: isAiOpen ? 'var(--primary-orange)' : 'var(--primary-orange-light)',
                color: isAiOpen ? 'white' : 'var(--primary-orange)',
                border: 'none',
                padding: '7px 14px',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
                fontFamily: 'inherit'
              }}
            >
              <Bot size={16} /> Huellitas AI
            </button>
          </div>
        </div>

        {children}
      </main>

      {/* --- RIGHT AI PANEL --- */}
      <aside
        className={`ai-panel ${isAiOpen ? 'open' : ''}`}
        aria-hidden={!isAiOpen}
        style={{ visibility: isAiOpen ? 'visible' : 'hidden' }}
      >
        <div className="ai-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="ai-header-icon"><Bot size={20} /></div>
            <div className="ai-header-info">
              <h3>Huellitas AI</h3>
              <p><span className="status-dot"></span> En línea</p>
            </div>
          </div>
          <button type="button" className="ai-close-btn" onClick={() => setIsAiOpen(false)} aria-label="Cerrar asistente IA"><X size={20} /></button>
        </div>

        <div className="ai-chat-area">
          {aiMessages.map((msg, index) => (
            <div key={index} className={`chat-bubble ${msg.role}`}>
              {msg.role === 'ai' ? renderAiInternalMessage(msg.text) : msg.text}

              {index === 0 && aiDogs.length > 0 && (
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px', overflowX: 'auto', paddingBottom: '4px' }}>
                  {aiDogs.slice(0, 3).map(dog => (
                    <div key={dog.id} style={{ minWidth: '112px', border: '1px solid #eee', borderRadius: '8px', padding: '8px', backgroundColor: '#fff' }}>
                      <img
                        src={dog.photo_url || DEFAULT_DOG_IMAGE}
                        alt={dog.name}
                        onError={handleDogImageError}
                        style={{ width: '100%', height: '64px', objectFit: 'cover', objectPosition: 'center 20%', borderRadius: '4px', marginBottom: '6px' }}
                      />
                      <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{dog.name}</div>
                      <div style={{ fontSize: '0.68rem', color: '#777' }}>
                        {formatDogAge(dog.age_months)}<br />{dog.temperament || 'Dócil'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {isAiLoading && (
            <div className="chat-bubble ai" style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>
              Huellitas AI está consultando la información...
            </div>
          )}
        </div>

        <div className="ai-input-area">
          <form onSubmit={handleAiSend} className="ai-input-wrapper">
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder="Pregunta algo sobre los perros..."
              disabled={isAiLoading}
            />
            <button type="submit" disabled={isAiLoading} title="Enviar pregunta">
              <Send size={15} />
            </button>
          </form>
        </div>
      </aside>

      {/* --- HELP MODAL --- */}
      {isHelpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setIsHelpOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(4px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#fff',
              borderRadius: '20px',
              padding: '1.75rem',
              width: '100%',
              maxWidth: '500px',
              maxHeight: '90dvh',
              overflowY: 'auto',
              boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b' }}>Centro de Ayuda — Panel Staff</h3>
              <button type="button" onClick={() => setIsHelpOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '1rem', lineHeight: 1.5 }}>
              Guía rápida del flujo operativo de <strong>Huellitas AI</strong>:
            </p>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', paddingLeft: '1.2rem', fontSize: '0.88rem', color: '#334155', lineHeight: 1.5, marginBottom: '1.25rem' }}>
              <li><strong>Perros:</strong> Registra rescatados, sus fotos y rasgos de convivencia (clave para el algoritmo KNN).</li>
              <li><strong>Solicitudes:</strong> Evalúa candidatos y muévelos por el tablero. Al aprobar una solicitud, el perro se marca automáticamente como adoptado y se agenda su seguimiento a 15 días.</li>
              <li><strong>Salud y Casas Puente:</strong> Registra vacunas/cirugías con próxima fecha y asigna hogares temporales disponibles.</li>
              <li><strong>Eventos:</strong> Las ferias activas que publiques aparecen automáticamente en el portal público y en el portal de adoptantes.</li>
            </ul>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                style={{ padding: '0.65rem 1.25rem', borderRadius: '10px', border: 'none', background: 'var(--primary-orange)', color: 'white', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @media (max-width: 768px) {
          .desktop-only-bell {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}
