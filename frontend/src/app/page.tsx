'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import {
  Dog, MapPin, Calendar, Heart, Search, ShieldCheck, Sparkles,
  Users, ArrowRight, Ruler, X
} from 'lucide-react';
import styles from './page.module.css';
import {
  DEFAULT_DOG_IMAGE,
  formatDateES,
  formatDogAge,
  handleDogImageError,
} from '@/lib/formatters';

export default function PublicLanding() {
  const [dogs, setDogs] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loadingDogs, setLoadingDogs] = useState(true);
  const [session, setSession] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>('client');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSize, setSelectedSize] = useState('todos');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [selectedDog, setSelectedDog] = useState<any | null>(null);

  const isStaff = ['admin', 'supervisor', 'staff', 'employee'].includes(userRole);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setSession(session);
        supabase.from('profiles').select('role').eq('id', session.user.id).single().then(({ data }) => {
          if (data?.role) setUserRole(data.role);
        });
      }
    });

    supabase
      .from('dogs')
      .select('*')
      .order('is_adopted', { ascending: true })
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setDogs(data);
        setLoadingDogs(false);
      });

    supabase
      .from('events')
      .select('id, title, description, event_date, location, status')
      .eq('status', 'upcoming')
      .order('event_date', { ascending: true })
      .limit(3)
      .then(({ data }) => {
        if (data) setEvents(data);
      });
  }, []);

  const filteredDogs = dogs.filter(dog => {
    if (onlyAvailable && dog.is_adopted) return false;
    const matchesSearch =
      (dog.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (dog.breed || '').toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (selectedSize !== 'todos') {
      const s = (dog.size || '').toLowerCase();
      if (selectedSize === 'pequeno' && !s.includes('pequeñ') && !s.includes('chico')) return false;
      if (selectedSize === 'mediano' && !s.includes('mediano')) return false;
      if (selectedSize === 'grande' && !s.includes('grande')) return false;
    }
    return true;
  });

  const portalHref = session ? (isStaff ? '/dashboard' : '/mi-cuenta') : '/login';

  return (
    <div className={styles.landingContainer}>
      {/* --- NAVBAR PUBLICA --- */}
      <nav className={styles.navbar}>
        <div className={styles.brand}>
          <Dog size={28} color="var(--primary-orange)" />
          <div>Huellitas<span>AI</span></div>
        </div>
        <div className={styles.navLinks}>
          <Link href="#adoptar" className={styles.navLink}>Adoptar</Link>
          {events.length > 0 && <Link href="#eventos" className={styles.navLink}>Eventos</Link>}
          <Link href="#nosotros" className={styles.navLink}>Nosotros</Link>
          <Link href="/donar" className={styles.navLink}>Donar</Link>
          {session ? (
            <Link href={portalHref} className={styles.loginBtn}>Mi Portal</Link>
          ) : (
            <Link href="/login" className={styles.loginBtn}>Iniciar Sesión</Link>
          )}
        </div>
      </nav>

      {/* --- HERO SECTION --- */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'var(--primary-orange-light, #fff5f0)',
            color: 'var(--primary-orange, #ff7f50)',
            padding: '6px 16px',
            borderRadius: '20px',
            fontSize: '0.84rem',
            fontWeight: 700,
            marginBottom: '1.25rem'
          }}>
            <Sparkles size={16} /> Adopciones Inteligentes con IA
          </div>
          <h1>Encuentra a tu <span>mejor amigo</span></h1>
          <p>Utilizamos Inteligencia Artificial para encontrar el perrito perfecto para tu estilo de vida y tu familia. No compres, dale un hogar a quien más lo necesita.</p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="#adoptar" className={styles.loginBtn} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '0.85rem 2rem', fontSize: '1rem' }}>
              Ver Perritos Disponibles <ArrowRight size={18} />
            </Link>
            <Link href="/donar" style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '0.85rem 1.85rem',
              fontSize: '1rem',
              backgroundColor: 'white',
              color: 'var(--primary-orange, #ff7f50)',
              border: '2px solid var(--primary-orange, #ff7f50)',
              borderRadius: '30px',
              fontWeight: 700,
              textDecoration: 'none'
            }}>
              Apoyar al Refugio <Heart size={18} fill="currentColor" />
            </Link>
          </div>
        </div>
      </section>

      {/* --- CATALOGO DE PERROS --- */}
      <section id="adoptar" className={styles.catalogSection}>
        <h2 className={styles.sectionTitle}>Nuestros peludos en adopción</h2>

        {/* Barra de Búsqueda y Filtros */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.85rem',
          flexWrap: 'wrap',
          marginBottom: '2rem',
          backgroundColor: 'white',
          padding: '0.9rem 1.25rem',
          borderRadius: '16px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
          border: '1px solid var(--border-color)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', flex: '1 1 240px', gap: '8px' }}>
            <Search size={19} color="var(--text-muted)" style={{ flexShrink: 0 }} />
            <input
              type="text"
              placeholder="Buscar por nombre o raza..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.95rem', fontFamily: 'inherit' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'pequeno', label: 'Pequeños' },
              { id: 'mediano', label: 'Medianos' },
              { id: 'grande', label: 'Grandes' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedSize(tab.id)}
                style={{
                  padding: '6px 13px',
                  borderRadius: '20px',
                  border: '1px solid',
                  borderColor: selectedSize === tab.id ? 'var(--primary-orange)' : '#e2e8f0',
                  backgroundColor: selectedSize === tab.id ? 'var(--primary-orange-light, #fff5f0)' : '#f8fafc',
                  color: selectedSize === tab.id ? 'var(--primary-orange, #ff7f50)' : '#64748b',
                  fontWeight: 600,
                  fontSize: '0.83rem',
                  cursor: 'pointer',
                  fontFamily: 'inherit'
                }}
              >
                {tab.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOnlyAvailable(v => !v)}
              style={{
                padding: '6px 13px',
                borderRadius: '20px',
                border: '1px solid',
                borderColor: onlyAvailable ? '#10b981' : '#e2e8f0',
                backgroundColor: onlyAvailable ? '#ecfdf5' : '#f8fafc',
                color: onlyAvailable ? '#047857' : '#64748b',
                fontWeight: 600,
                fontSize: '0.83rem',
                cursor: 'pointer',
                fontFamily: 'inherit'
              }}
            >
              {onlyAvailable ? '✓ Solo disponibles' : 'Solo disponibles'}
            </button>
          </div>
        </div>

        {loadingDogs ? (
          <div className={styles.dogGrid}>
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="skeleton-box" style={{ height: '390px', borderRadius: '24px' }} />
            ))}
          </div>
        ) : filteredDogs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#64748b' }}>
            <Dog size={64} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
            <h3>No encontramos perritos con esos criterios</h3>
            <p>Intenta con otra búsqueda o limpia los filtros.</p>
          </div>
        ) : (
          <div className={styles.dogGrid}>
            {filteredDogs.map(dog => (
              <div key={dog.id} className={styles.dogCard}>
                <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setSelectedDog(dog)}>
                  <img
                    src={dog.photo_url || DEFAULT_DOG_IMAGE}
                    alt={dog.name}
                    onError={handleDogImageError}
                    className={styles.dogImage}
                  />
                  {dog.is_adopted && (
                    <span style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      backgroundColor: '#10b981',
                      color: 'white',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: '12px',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
                    }}>
                      ✓ Adoptado
                    </span>
                  )}
                </div>

                <div className={styles.dogInfo}>
                  <div className={styles.dogName}>{dog.name}</div>

                  <div className={styles.dogDetails} style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div className={styles.dogDetailItem}>
                      <Calendar size={14} color="var(--primary-orange)" />
                      {formatDogAge(dog.age_months)}
                    </div>
                    <div className={styles.dogDetailItem}>
                      <Ruler size={14} color="var(--primary-orange)" />
                      {(dog.size || 'Mediano').split(' ')[0]}
                    </div>
                  </div>

                  <p style={{ fontSize: '0.84rem', color: '#64748b', marginBottom: '1.25rem', lineHeight: 1.45 }}>
                    <strong>Raza:</strong> {dog.breed || 'Mestizo'}<br />
                    {dog.good_with_kids && <span style={{ color: '#10b981', fontWeight: 600 }}>👶 Apto para niños</span>}
                  </p>

                  <button
                    type="button"
                    onClick={() => setSelectedDog(dog)}
                    className={styles.adoptBtn}
                    style={{ border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    <Heart size={17} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '6px' }} fill="currentColor" />
                    {dog.is_adopted ? 'Ver su Perfil' : 'Conocer y Adoptar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* --- PROXIMOS EVENTOS Y FERIAS --- */}
      {events.length > 0 && (
        <section id="eventos" style={{ padding: '4rem 1.5rem', backgroundColor: '#fffaf5', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', textAlign: 'center', marginBottom: '0.5rem' }}>
              Próximas Ferias y Eventos
            </h2>
            <p style={{ textAlign: 'center', color: '#64748b', marginBottom: '2.5rem' }}>
              Ven a conocer en persona a nuestros peludos rescatados.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem' }}>
              {events.map(ev => (
                <div key={ev.id} style={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: '18px', padding: '1.5rem', boxShadow: '0 6px 20px rgba(0,0,0,0.03)' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff5f0', color: 'var(--primary-orange)', padding: '4px 10px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                    <Calendar size={13} /> {formatDateES(ev.event_date)}
                  </div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>{ev.title}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.88rem', color: '#64748b', marginBottom: '0.6rem' }}>
                    <MapPin size={15} color="var(--primary-orange)" /> {ev.location}
                  </div>
                  {ev.description && (
                    <p style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: 1.5 }}>{ev.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* --- SECCIÓN SOBRE NOSOTROS --- */}
      <section id="nosotros" style={{
        padding: '4.5rem 1.5rem',
        backgroundColor: '#ffffff',
        borderTop: '1px solid var(--border-color)',
        borderBottom: '1px solid var(--border-color)'
      }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', marginBottom: '1rem' }}>
            Sobre Huellitas AI
          </h2>
          <p style={{ fontSize: '1.05rem', color: '#64748b', maxWidth: '750px', margin: '0 auto 2.5rem', lineHeight: 1.6 }}>
            Somos una plataforma comprometida con transformar los rescates y adopciones de animales mediante tecnología ética. Nuestro objetivo es que cada perrito encuentre un hogar para toda la vida.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
            <div style={{ padding: '1.75rem', borderRadius: '16px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ width: 50, height: 50, borderRadius: '50%', backgroundColor: 'var(--primary-orange-light, #fff5f0)', color: 'var(--primary-orange, #ff7f50)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <Sparkles size={26} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem', color: '#1e293b' }}>Algoritmo de Compatibilidad</h3>
              <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: 1.5 }}>
                Evaluamos el espacio en casa, convivencia con niños y nivel de energía para calcular el match ideal.
              </p>
            </div>

            <div style={{ padding: '1.75rem', borderRadius: '16px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ width: 50, height: 50, borderRadius: '50%', backgroundColor: '#ecfdf5', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <ShieldCheck size={26} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem', color: '#1e293b' }}>Salud y Vacunación</h3>
              <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: 1.5 }}>
                Cada perrito cuenta con un expediente médico digital que documenta vacunas, desparasitaciones y esterilización.
              </p>
            </div>

            <div style={{ padding: '1.75rem', borderRadius: '16px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ width: 50, height: 50, borderRadius: '50%', backgroundColor: '#eff6ff', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <Users size={26} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem', color: '#1e293b' }}>Seguimiento Post-Adopción</h3>
              <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: 1.5 }}>
                Acompañamos a las familias en las primeras semanas para asegurar una adaptación cariñosa y responsable.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer style={{
        backgroundColor: '#0f172a',
        color: '#94a3b8',
        padding: '3rem 1.5rem 2rem',
        textAlign: 'center',
        fontSize: '0.9rem'
      }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem', borderBottom: '1px solid #334155', paddingBottom: '2rem', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white', fontWeight: 700, fontSize: '1.25rem' }}>
            <Dog size={24} color="var(--primary-orange, #ff7f50)" /> Huellitas AI
          </div>
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link href="#adoptar" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Adoptar</Link>
            {events.length > 0 && <Link href="#eventos" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Eventos</Link>}
            <Link href="#nosotros" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Nosotros</Link>
            <Link href="/donar" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Donar</Link>
            <Link href={isStaff ? '/dashboard' : '/login'} style={{ color: '#cbd5e1', textDecoration: 'none' }}>
              {isStaff ? 'Panel Staff' : 'Acceso Staff'}
            </Link>
          </div>
        </div>
        <div>
          © {new Date().getFullYear()} Huellitas AI. Plataforma de Adopción Responsable de Mascotas.
        </div>
      </footer>

      {/* --- MODAL DE FICHA DEL PERRO EN PORTAL PUBLICO --- */}
      {selectedDog && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedDog(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#fff',
              borderRadius: '22px',
              width: '100%',
              maxWidth: '470px',
              maxHeight: '90dvh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
            }}
          >
            <div style={{ position: 'relative', height: '250px' }}>
              <img
                src={selectedDog.photo_url || DEFAULT_DOG_IMAGE}
                alt={selectedDog.name}
                onError={handleDogImageError}
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%' }}
              />
              <button
                type="button"
                onClick={() => setSelectedDog(null)}
                aria-label="Cerrar ficha"
                style={{ position: 'absolute', top: '12px', right: '12px', background: 'rgba(255,255,255,0.92)', border: 'none', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#334155' }}
              >
                <X size={18} />
              </button>
              {selectedDog.is_adopted && (
                <span style={{ position: 'absolute', bottom: '12px', left: '12px', background: '#10b981', color: '#fff', padding: '4px 12px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700 }}>
                  ✓ Ya fue adoptado
                </span>
              )}
            </div>

            <div style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1e293b', marginBottom: '0.25rem' }}>{selectedDog.name}</h3>
              <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
                {selectedDog.breed || 'Mestizo'} · {formatDogAge(selectedDog.age_months)}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
                <div style={{ background: '#f8fafc', padding: '0.65rem 0.85rem', borderRadius: '10px' }}>
                  <div style={{ color: '#64748b', fontSize: '0.74rem' }}>Tamaño</div>
                  <div style={{ fontWeight: 700, color: '#1e293b' }}>{selectedDog.size || 'Mediano'}</div>
                </div>
                <div style={{ background: '#f8fafc', padding: '0.65rem 0.85rem', borderRadius: '10px' }}>
                  <div style={{ color: '#64748b', fontSize: '0.74rem' }}>Energía</div>
                  <div style={{ fontWeight: 700, color: '#1e293b' }}>{selectedDog.energy_level || 'Moderado'}</div>
                </div>
                <div style={{ background: '#f8fafc', padding: '0.65rem 0.85rem', borderRadius: '10px' }}>
                  <div style={{ color: '#64748b', fontSize: '0.74rem' }}>Temperamento</div>
                  <div style={{ fontWeight: 700, color: '#1e293b' }}>{selectedDog.temperament || 'Amigable'}</div>
                </div>
                <div style={{ background: '#f8fafc', padding: '0.65rem 0.85rem', borderRadius: '10px' }}>
                  <div style={{ color: '#64748b', fontSize: '0.74rem' }}>Salud</div>
                  <div style={{ fontWeight: 700, color: '#1e293b' }}>{selectedDog.health_status || 'En seguimiento'}</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
                {selectedDog.good_with_kids && <span style={{ background: '#ecfdf5', color: '#047857', padding: '4px 10px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 600 }}>👶 Apto niños</span>}
                {selectedDog.good_with_other_dogs && <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '4px 10px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 600 }}>🐶 Convive con perros</span>}
                {selectedDog.good_with_cats && <span style={{ background: '#faf5ff', color: '#7e22ce', padding: '4px 10px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 600 }}>🐱 Convive con gatos</span>}
              </div>

              {selectedDog.is_adopted ? (
                <div style={{ textAlign: 'center', padding: '0.85rem', background: '#ecfdf5', color: '#047857', borderRadius: '12px', fontWeight: 600, fontSize: '0.9rem' }}>
                  ¡{selectedDog.name} ya encontró una familia llena de amor! 🎉
                </div>
              ) : (
                <Link
                  href={session ? '/mi-cuenta' : '/login'}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%', padding: '0.9rem', borderRadius: '12px', background: 'var(--primary-orange)', color: '#fff', fontWeight: 700, textDecoration: 'none' }}
                >
                  <Heart size={18} fill="currentColor" />
                  {session ? 'Ir a Mi Portal para Adoptar' : 'Inicia Sesión para Adoptar'}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
