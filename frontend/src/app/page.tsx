'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import { Dog, MapPin, Calendar, Heart, Search, ShieldCheck, Sparkles, Users, CheckCircle2, ArrowRight } from 'lucide-react';
import styles from './page.module.css';

export default function PublicLanding() {
  const [dogs, setDogs] = useState<any[]>([]);
  const [session, setSession] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>('client');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSize, setSelectedSize] = useState('todos');
  
  const isStaff = ['admin', 'supervisor', 'staff', 'employee'].includes(userRole);
  
  useEffect(() => {
    // Verificar si hay sesión iniciada
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setSession(session);
        supabase.from('profiles').select('role').eq('id', session.user.id).single().then(({data}) => {
          if (data?.role) setUserRole(data.role);
        });
      }
    });

    // Obtenemos a todos los perritos de la base de datos
    supabase.from('dogs').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      if (data) setDogs(data);
    });
  }, []);

  const filteredDogs = dogs.filter(dog => {
    // En el portal público mostramos prioritariamente a los disponibles
    const matchesSearch = (dog.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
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

  return (
    <div className={styles.landingContainer}>
      {/* --- NAVBAR PUBLICA --- */}
      <nav className={styles.navbar}>
        <div className={styles.brand}>
          <Dog size={32} color="var(--primary-orange)" />
          <div>Huellitas<span>AI</span></div>
        </div>
        <div className={styles.navLinks}>
          <Link href="#adoptar" className={styles.navLink}>Adoptar</Link>
          <Link href="#nosotros" className={styles.navLink}>Nosotros</Link>
          <Link href="/donar" className={styles.navLink}>Donar</Link>
          {session ? (
            <Link href={isStaff ? '/dashboard' : '/mi-cuenta'} className={styles.loginBtn}>Mi Portal</Link>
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
            fontSize: '0.85rem',
            fontWeight: 700,
            marginBottom: '1.25rem'
          }}>
            <Sparkles size={16}/> Adopciones Inteligentes con Algoritmo KNN
          </div>
          <h1>Encuentra a tu <span>mejor amigo</span></h1>
          <p>Utilizamos Inteligencia Artificial para encontrar el perrito perfecto para tu estilo de vida y tu familia. No compres, dale un hogar a quien más lo necesita.</p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="#adoptar" className={styles.loginBtn} style={{display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '0.9rem 2.2rem', fontSize: '1.05rem'}}>
              Ver Perritos Disponibles <ArrowRight size={18}/>
            </Link>
            <Link href="/donar" style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '0.9rem 2rem',
              fontSize: '1.05rem',
              backgroundColor: 'white',
              color: 'var(--primary-orange, #ff7f50)',
              border: '2px solid var(--primary-orange, #ff7f50)',
              borderRadius: '30px',
              fontWeight: 700,
              textDecoration: 'none'
            }}>
              Apoyar al Refugio <Heart size={18} fill="currentColor"/>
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
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '2.5rem',
          backgroundColor: 'white',
          padding: '1rem 1.5rem',
          borderRadius: '16px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
          border: '1px solid var(--border-color)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: '220px', gap: '8px' }}>
            <Search size={20} color="var(--text-muted)" />
            <input 
              type="text" 
              placeholder="Buscar por nombre o raza (ej. Max, Labrador)..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.95rem', fontFamily: 'inherit' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'pequeno', label: 'Pequeños' },
              { id: 'mediano', label: 'Medianos' },
              { id: 'grande', label: 'Grandes' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setSelectedSize(tab.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  border: '1px solid',
                  borderColor: selectedSize === tab.id ? 'var(--primary-orange)' : '#e2e8f0',
                  backgroundColor: selectedSize === tab.id ? 'var(--primary-orange-light, #fff5f0)' : '#f8fafc',
                  color: selectedSize === tab.id ? 'var(--primary-orange, #ff7f50)' : '#64748b',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredDogs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#64748b' }}>
            <Dog size={64} style={{ margin: '0 auto 1rem', opacity: 0.3 }}/>
            <h3>No encontramos perritos con esos criterios</h3>
            <p>Intenta con otra búsqueda o limpia los filtros.</p>
          </div>
        ) : (
          <div className={styles.dogGrid}>
            {filteredDogs.map(dog => (
              <div key={dog.id} className={styles.dogCard}>
                <div style={{ position: 'relative' }}>
                  {dog.photo_url ? (
                    <img src={dog.photo_url} alt={dog.name} className={styles.dogImage} />
                  ) : (
                    <div className={styles.noImage}>
                      <Dog size={64} />
                    </div>
                  )}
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
                  
                  <div className={styles.dogDetails}>
                    <div className={styles.dogDetailItem}>
                      <Calendar size={15} color="var(--primary-orange)"/> 
                      {dog.age_months ? `${dog.age_months} m` : 'Edad secreta'}
                    </div>
                    <div className={styles.dogDetailItem}>
                      <MapPin size={15} color="var(--primary-orange)"/> 
                      {dog.size || 'Mediano'}
                    </div>
                  </div>

                  <p style={{fontSize: '0.82rem', color: '#64748b', marginBottom: '1.25rem', lineHeight: 1.4}}>
                    <strong>Raza:</strong> {dog.breed || 'Mestizo'}<br/>
                    {dog.good_with_kids && <span style={{color: '#10b981', fontWeight: 600}}>👶 Excelente con niños</span>}
                  </p>

                  {/* Si tiene sesión, va a su portal, si no al login */}
                  <Link href={session ? (isStaff ? '/dashboard' : '/mi-cuenta') : "/login"} className={styles.adoptBtn}>
                    <Heart size={18} style={{display:'inline', verticalAlign:'middle', marginRight:'6px'}} fill="currentColor"/>
                    {dog.is_adopted ? 'Conocer su Historia' : '¡Quiero Adoptarlo!'}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* --- SECCIÓN SOBRE NOSOTROS --- */}
      <section id="nosotros" style={{
        padding: '5rem 2rem',
        backgroundColor: '#ffffff',
        borderTop: '1px solid var(--border-color)',
        borderBottom: '1px solid var(--border-color)'
      }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.2rem', fontWeight: 800, color: '#1e293b', marginBottom: '1rem' }}>
            Sobre Huellitas AI
          </h2>
          <p style={{ fontSize: '1.1rem', color: '#64748b', maxWidth: '750px', margin: '0 auto 3rem', lineHeight: 1.6 }}>
            Somos una plataforma comprometida con transformar los rescates y adopciones de animales mediante tecnología ética. Nuestro objetivo es que cada perrito encuentre un hogar para toda la vida.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '2rem' }}>
            <div style={{ padding: '2rem', borderRadius: '16px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ width: 50, height: 50, borderRadius: '50%', backgroundColor: 'var(--primary-orange-light, #fff5f0)', color: 'var(--primary-orange, #ff7f50)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <Sparkles size={26}/>
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem', color: '#1e293b' }}>Algoritmo de Compatibilidad</h3>
              <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: 1.5 }}>
                Evaluamos el espacio en casa, convivencia con niños y nivel de energía para calcular el match ideal.
              </p>
            </div>

            <div style={{ padding: '2rem', borderRadius: '16px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ width: 50, height: 50, borderRadius: '50%', backgroundColor: '#ecfdf5', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <ShieldCheck size={26}/>
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem', color: '#1e293b' }}>Salud y Vacunación</h3>
              <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: 1.5 }}>
                Cada perrito cuenta con un expediente médico digital que documenta vacunas, desparasitaciones y esterilización.
              </p>
            </div>

            <div style={{ padding: '2rem', borderRadius: '16px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ width: 50, height: 50, borderRadius: '50%', backgroundColor: '#eff6ff', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <Users size={26}/>
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem', color: '#1e293b' }}>Seguimiento Post-Adopción</h3>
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
        padding: '3rem 2rem 2rem',
        textAlign: 'center',
        fontSize: '0.9rem'
      }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem', borderBottom: '1px solid #334155', paddingBottom: '2rem', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white', fontWeight: 700, fontSize: '1.25rem' }}>
            <Dog size={24} color="var(--primary-orange, #ff7f50)" /> Huellitas AI
          </div>
          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            <Link href="#adoptar" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Adoptar</Link>
            <Link href="#nosotros" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Nosotros</Link>
            <Link href="/donar" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Donar</Link>
            <Link href="/login" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Acceso Staff</Link>
          </div>
        </div>
        <div>
          © {new Date().getFullYear()} Huellitas AI. Plataforma de Adopción Responsable de Mascotas.
        </div>
      </footer>
    </div>
  );
}
