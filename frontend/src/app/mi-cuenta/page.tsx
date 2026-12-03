'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import {
  FileUp, Sparkles, Dog, CheckCircle2, Circle, Clock, Home, Settings,
  LogOut, ArrowLeftRight, Bot, Send, Menu, X, Heart, Edit3, Search,
  Calendar, MapPin, ShieldAlert, SlidersHorizontal
} from 'lucide-react';
import styles from './mi-cuenta.module.css';
import matchStyles from './match.module.css';
import SwipeCard from '@/components/SwipeCard';
import { useToast } from '@/components/ToastProvider';
import {
  DEFAULT_DOG_IMAGE,
  formatDateES,
  formatDogAge,
  handleDogImageError,
  sanitizeAndFormatChatText,
} from '@/lib/formatters';

export default function ClientDashboard() {
  const router = useRouter();
  const { toast, confirmAction } = useToast();

  const [session, setSession] = useState<any>(null);
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState<string>('client');
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [allDogs, setAllDogs] = useState<any[]>([]);
  const [matchDogs, setMatchDogs] = useState<any[]>([]);
  const [favoriteDogs, setFavoriteDogs] = useState<any[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // View State
  const [currentView, setCurrentView] = useState('inicio'); // inicio, match, favorites, catalog, events, chat, profile
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedDog, setSelectedDog] = useState<any>(null);
  const [legalNoticeModal, setLegalNoticeModal] = useState<{ title: string; body: string } | null>(null);

  // Catalog filters
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogSize, setCatalogSize] = useState('todos');
  const [catalogOnlyAvailable, setCatalogOnlyAvailable] = useState(true);

  // Profile form
  const [fullNameInput, setFullNameInput] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Chat state
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([
    { role: 'ai', content: '¡Hola! Soy Huellitas AI, tu asistente experto en adopciones. Cuéntame, ¿qué tipo de perrito estás buscando o cómo es tu estilo de vida?' }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const isStaff = ['admin', 'supervisor', 'staff', 'employee'].includes(userRole);

  const sendMessage = async () => {
    if (!inputMessage.trim() || isTyping) return;
    const userMsg = inputMessage.trim();
    const historyPayload = messages.map((m) => ({
      role: m.role === 'ai' ? 'assistant' : 'user',
      content: m.content,
    }));
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInputMessage('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, history: historyPayload })
      });
      const data = await response.json();
      setMessages(prev => [...prev, { role: 'ai', content: data.reply || 'No pude generar una respuesta.' }]);
    } catch {
      setMessages(prev => [...prev, { role: 'ai', content: 'Ups, tuve un problema conectándome con el asistente. Intenta de nuevo en unos segundos.' }]);
    }
    setIsTyping(false);
  };

  const loadAIRecommendations = async (userId: string) => {
    try {
      const { data: prefs } = await supabase.from('user_preferences').select('*').eq('user_id', userId).single();
      const { data: favs } = await supabase.from('user_favorites').select('dog_id').eq('user_id', userId);
      const fav_dog_ids = favs ? favs.map(f => f.dog_id) : [];

      const matchResponse = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, prefs: prefs || {}, fav_dog_ids })
      });
      const matchData = await matchResponse.json();
      if (matchData.matches) setMatchDogs(matchData.matches);
    } catch (err) {
      console.error('Error fetching match', err);
    }
  };

  useEffect(() => {
    async function loadClientData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }
      setSession(session);

      const { data: prefs } = await supabase.from('user_preferences').select('*').eq('user_id', session.user.id).single();
      if (!prefs) {
        router.push('/mi-cuenta/onboarding');
        return;
      }

      const [profileRes, reqsRes, dogsRes, favsRes, eventsRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', session.user.id).single(),
        supabase.from('adoption_requests').select('*, dogs(name, photo_url)').eq('client_id', session.user.id).order('created_at', { ascending: false }),
        supabase.from('dogs').select('*').order('is_adopted', { ascending: true }).order('created_at', { ascending: false }),
        supabase.from('user_favorites').select('id, dog_id, dogs(*)').eq('user_id', session.user.id),
        supabase.from('events').select('*, event_dogs(dog_id, dogs(id, name))').eq('status', 'upcoming').order('event_date', { ascending: true }),
      ]);

      if (profileRes.data) {
        setUserName(profileRes.data.full_name?.split(' ')[0] || 'Adoptante');
        setFullNameInput(profileRes.data.full_name || '');
        setUserRole(profileRes.data.role || 'client');
      }
      setUserEmail(session.user.email || '');

      if (reqsRes.data) setMyRequests(reqsRes.data);
      if (dogsRes.data) setAllDogs(dogsRes.data);
      if (favsRes.data) setFavoriteDogs(favsRes.data.filter((f: any) => Boolean(f.dogs)));
      if (eventsRes.data) setUpcomingEvents(eventsRes.data);

      await loadAIRecommendations(session.user.id);
      setLoading(false);
    }

    loadClientData();
  }, [router]);

  const handleSwipe = async (direction: 'left' | 'right', dogId: string) => {
    if (direction === 'right') {
      const alreadyFav = favoriteDogs.some(f => f.dog_id === dogId);
      if (!alreadyFav) {
        await supabase.from('user_favorites').insert({ user_id: session.user.id, dog_id: dogId });
        const favDog = matchDogs.find(d => d.id === dogId);
        if (favDog) setFavoriteDogs(prev => [...prev, { dog_id: dogId, dogs: favDog }]);
        toast('¡Guardado en tus favoritos! ❤️', 'success');
      }
    }

    setTimeout(() => {
      setMatchDogs(prev => prev.filter(d => d.id !== dogId));
    }, 260);
  };

  const removeFavorite = async (_favId: string, dogId: string) => {
    await supabase.from('user_favorites').delete().eq('user_id', session.user.id).eq('dog_id', dogId);
    setFavoriteDogs(prev => prev.filter(f => f.dogs?.id !== dogId && f.dog_id !== dogId));
    toast('Eliminado de favoritos.', 'info');
    loadAIRecommendations(session.user.id);
  };

  const requestAdoption = async (dogId: string) => {
    const existing = myRequests.find(r => r.dog_id === dogId && r.status !== 'rejected');
    if (existing) {
      toast('Ya tienes una solicitud activa para este perrito.', 'warning');
      return;
    }

    const { data, error } = await supabase
      .from('adoption_requests')
      .insert({
        client_id: session.user.id,
        dog_id: dogId,
        status: 'pending'
      })
      .select('*, dogs(name, photo_url)')
      .single();

    if (error) {
      toast('Hubo un error al enviar tu solicitud.', 'error');
      return;
    }

    setMyRequests(prev => [data, ...prev]);
    setSelectedDog(null);
    toast('¡Solicitud de adopción enviada con éxito! Nos pondremos en contacto pronto.', 'success');
    switchView('inicio');
  };

  const cancelRequest = async (req: any) => {
    const ok = await confirmAction({
      title: 'Cancelar solicitud',
      message: `¿Deseas cancelar tu solicitud de adopción para ${req.dogs?.name || 'este perrito'}?`,
      confirmText: 'Sí, cancelar',
      danger: true,
    });
    if (!ok) return;

    const { error } = await supabase.from('adoption_requests').delete().eq('id', req.id).eq('client_id', session.user.id);
    if (error) {
      toast('No se pudo cancelar la solicitud: ' + error.message, 'error');
    } else {
      setMyRequests(prev => prev.filter(r => r.id !== req.id));
      toast('Solicitud cancelada.', 'info');
    }
  };

  const renderChatMessage = (content: string) => {
    const parts = content.split(/(\[\s*DOG_CARD:\s*[^\]]+?\s*\])/gi);
    return parts.map((part, index) => {
      const match = part.match(/^\[\s*DOG_CARD:\s*([^\]]+?)\s*\]$/i);
      if (match) {
        const rawDogName = match[1].trim().replace(/[.,;:!]+$/, '').toLowerCase();
        const dog = allDogs.find(d => {
          const dName = (d.name || '').trim().toLowerCase();
          return dName === rawDogName || dName.includes(rawDogName) || rawDogName.includes(dName);
        });

        if (dog) {
          return (
            <div
              key={index}
              style={{
                marginTop: '0.85rem',
                marginBottom: '0.4rem',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                overflow: 'hidden',
                backgroundColor: 'white',
                maxWidth: '240px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.06)'
              }}
            >
              <div style={{ position: 'relative', width: '100%', height: '155px', backgroundColor: '#f8fafc' }}>
                <img
                  src={dog.photo_url || DEFAULT_DOG_IMAGE}
                  alt={dog.name}
                  onError={handleDogImageError}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%' }}
                />
                {dog.size && (
                  <span style={{ position: 'absolute', bottom: '8px', left: '8px', backgroundColor: 'rgba(15, 23, 42, 0.72)', color: 'white', fontSize: '0.7rem', fontWeight: 600, padding: '2px 8px', borderRadius: '8px' }}>
                    {dog.size}
                  </span>
                )}
              </div>
              <div style={{ padding: '0.85rem', textAlign: 'center' }}>
                <h4 style={{ margin: '0 0 0.2rem 0', color: '#1e293b', fontSize: '1.05rem', fontWeight: 700 }}>{dog.name.trim()}</h4>
                <p style={{ margin: '0 0 0.65rem 0', color: '#64748b', fontSize: '0.78rem' }}>{dog.breed || 'Mestizo'} · {formatDogAge(dog.age_months)}</p>
                <button
                  type="button"
                  onClick={() => setSelectedDog(dog)}
                  style={{ backgroundColor: 'var(--primary-orange-light)', color: 'var(--primary-orange)', border: 'none', padding: '0.5rem 0.85rem', borderRadius: '8px', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', width: '100%', fontFamily: 'inherit' }}
                >
                  Ver ficha completa
                </button>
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
          style={{ display: 'inline-block' }}
        />
      );
    });
  };

  const getStepProgress = (status: string) => {
    if (status === 'pending') return 1;
    if (status === 'reviewing') return 2;
    if (status === 'interview') return 3;
    if (status === 'approved') return 4;
    if (status === 'rejected') return -1;
    return 1;
  };

  const updateProfile = async () => {
    if (!session) return;
    if (!fullNameInput.trim()) {
      toast('Tu nombre completo no puede estar vacío.', 'warning');
      return;
    }
    if (newPassword.trim().length > 0) {
      if (newPassword.length < 6) {
        toast('La contraseña debe tener al menos 6 caracteres.', 'warning');
        return;
      }
      if (newPassword !== confirmPassword) {
        toast('Las contraseñas no coinciden.', 'error');
        return;
      }
    }

    const { error: pErr } = await supabase.from('profiles').update({ full_name: fullNameInput.trim() }).eq('id', session.user.id);
    if (pErr) {
      toast('Error actualizando perfil: ' + pErr.message, 'error');
      return;
    }
    setUserName(fullNameInput.trim().split(' ')[0]);

    if (newPassword.trim().length > 0) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        toast('Error al actualizar contraseña: ' + error.message, 'error');
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
    }
    toast('Perfil actualizado con éxito.', 'success');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    if (typeof window !== 'undefined') sessionStorage.clear();
    router.push('/login');
  };

  const switchView = (view: string) => {
    setCurrentView(view);
    setIsMobileMenuOpen(false);
  };

  const navItemStyle = (viewName: string): React.CSSProperties => ({
    padding: '0.78rem 1rem',
    borderRadius: '10px',
    backgroundColor: currentView === viewName ? 'var(--primary-orange-light)' : 'transparent',
    color: currentView === viewName ? 'var(--primary-orange)' : '#64748b',
    fontWeight: currentView === viewName ? 600 : 500,
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    cursor: 'pointer',
    border: 'none',
    width: '100%',
    textAlign: 'left',
    fontFamily: 'inherit',
    fontSize: '0.94rem',
  });

  const filteredCatalogDogs = allDogs.filter(dog => {
    if (catalogOnlyAvailable && dog.is_adopted) return false;
    const q = catalogSearch.toLowerCase();
    const matchesQ = (dog.name || '').toLowerCase().includes(q) || (dog.breed || '').toLowerCase().includes(q);
    if (!matchesQ) return false;
    if (catalogSize !== 'todos') {
      const s = (dog.size || '').toLowerCase();
      if (catalogSize === 'pequeno' && !s.includes('pequeñ') && !s.includes('chico')) return false;
      if (catalogSize === 'mediano' && !s.includes('mediano')) return false;
      if (catalogSize === 'grande' && !s.includes('grande')) return false;
    }
    return true;
  });

  if (loading) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', color: '#64748b', gap: '0.75rem', fontWeight: 600 }}>
        <Dog size={28} color="var(--primary-orange)" />
        <span>Preparando tu portal de adoptante...</span>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {isMobileMenuOpen && (
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 90 }}
        />
      )}

      {/* --- SIDEBAR --- */}
      <aside className={`${styles.sidebar} ${isMobileMenuOpen ? styles.open : ''}`}>
        <button type="button" aria-label="Cerrar menú" className={styles.closeSidebarBtn} onClick={() => setIsMobileMenuOpen(false)}>
          <X size={24} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', marginBottom: '2rem' }}>
          <Dog size={24} color="var(--primary-orange)" />
          <div>
            <span>Huellitas</span>
            <div style={{ fontSize: '0.65rem', backgroundColor: '#e2e8f0', padding: '2px 8px', borderRadius: '12px', color: '#64748b', display: 'inline-block', marginLeft: '6px' }}>Adoptante</div>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flexGrow: 1 }}>
          <button type="button" onClick={() => switchView('inicio')} style={navItemStyle('inicio')}>
            <Home size={18} /> Mi Inicio
          </button>
          <button type="button" onClick={() => switchView('match')} style={navItemStyle('match')}>
            <Sparkles size={18} /> Huellita Match AI
          </button>
          <button type="button" onClick={() => switchView('favorites')} style={navItemStyle('favorites')}>
            <Heart size={18} /> Mis Favoritos {favoriteDogs.length > 0 && `(${favoriteDogs.length})`}
          </button>
          <button type="button" onClick={() => switchView('catalog')} style={navItemStyle('catalog')}>
            <Dog size={18} /> Catálogo Completo
          </button>
          <button type="button" onClick={() => switchView('events')} style={navItemStyle('events')}>
            <Calendar size={18} /> Ferias y Eventos
          </button>
          <button type="button" onClick={() => switchView('chat')} style={navItemStyle('chat')}>
            <Bot size={18} /> Asistente Chatbot
          </button>
          <button type="button" onClick={() => switchView('profile')} style={navItemStyle('profile')}>
            <Settings size={18} /> Configuración
          </button>
        </nav>

        {/* Navegación entre portales (Portal Interno SOLO para staff) */}
        <div style={{ marginTop: '1.5rem', marginBottom: '1.25rem', borderTop: '1px solid #e2e8f0', paddingTop: '1.25rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.5rem' }}>
            {isStaff ? 'Cambiar de Portal' : 'Accesos'}
          </div>
          {isStaff && (
            <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0.55rem 0.65rem', color: '#3b82f6', fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none', backgroundColor: '#eff6ff', borderRadius: '8px', marginBottom: '8px' }}>
              <ArrowLeftRight size={14} /> Ir al Portal Interno
            </Link>
          )}
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0.55rem 0.65rem', color: '#10b981', fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none', backgroundColor: '#ecfdf5', borderRadius: '8px' }}>
            <ArrowLeftRight size={14} /> Ir al Portal Público
          </Link>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'var(--primary-orange-light)', color: 'var(--primary-orange)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0 }}>
              {(userName || 'A').charAt(0).toUpperCase()}
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#334155', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {userName || 'Adoptante'}
            </div>
          </div>
          <button type="button" onClick={handleLogout} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '4px' }} title="Cerrar Sesión">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* --- MAIN CONTENT --- */}
      <main className={styles.main}>
        <button type="button" className={styles.mobileMenuBtn} onClick={() => setIsMobileMenuOpen(true)}>
          <Menu size={20} /> Menú
        </button>

        <h1 style={{ fontSize: '1.7rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.4rem' }}>
          ¡Hola, {userName || 'Adoptante'}! 👋
        </h1>
        <p style={{ color: '#64748b', marginBottom: '2rem', fontSize: '0.95rem' }}>
          {currentView === 'inicio'
            ? 'Este es el centro de control de tu proceso de adopción.'
            : currentView === 'match'
            ? 'Desliza a la derecha para guardar en favoritos, o a la izquierda para pasar.'
            : currentView === 'favorites'
            ? 'Tus perritos guardados listos para solicitar adopción.'
            : currentView === 'events'
            ? 'Conoce las próximas ferias y eventos presenciales de la fundación.'
            : currentView === 'profile'
            ? 'Administra tu cuenta y tus preferencias de compatibilidad.'
            : 'Explora, adopta y da amor.'}
        </p>

        {/* --- INICIO VIEW --- */}
        {currentView === 'inicio' && (
          <div className={styles.grid}>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#334155', marginBottom: '1rem' }}>Tus Solicitudes</h2>
              {myRequests.length === 0 ? (
                <div style={{ border: '1px dashed #cbd5e1', borderRadius: '14px', padding: '2.5rem 1.5rem', textAlign: 'center', backgroundColor: '#fff' }}>
                  <Dog size={36} color="#94a3b8" style={{ margin: '0 auto 0.75rem' }} />
                  <p style={{ color: '#64748b', marginBottom: '1rem' }}>Aún no tienes solicitudes de adopción activas.</p>
                  <button type="button" onClick={() => switchView('match')} style={{ backgroundColor: 'var(--primary-orange)', border: 'none', padding: '0.65rem 1.25rem', borderRadius: '10px', fontWeight: 600, color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                    Descubrir Perritos con IA
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {myRequests.map(req => {
                    const step = getStepProgress(req.status);
                    const progressPercent = step <= 1 ? 0 : ((step - 1) / 3) * 100;
                    return (
                      <div key={req.id} style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                          <img
                            src={req.dogs?.photo_url || DEFAULT_DOG_IMAGE}
                            alt={req.dogs?.name || 'Perrito'}
                            onError={handleDogImageError}
                            style={{ width: 58, height: 58, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center 20%', flexShrink: 0 }}
                          />
                          <div style={{ flex: 1, minWidth: '140px' }}>
                            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>{req.dogs?.name || 'Perrito'}</h4>
                            <p style={{ fontSize: '0.84rem', color: '#64748b', margin: '2px 0 0' }}>
                              Solicitado el {formatDateES(req.created_at)}
                            </p>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {step === -1 && <span style={{ backgroundColor: '#fee2e2', color: '#ef4444', padding: '4px 12px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700 }}>RECHAZADA</span>}
                            {step === 4 && <span style={{ backgroundColor: '#dcfce7', color: '#16a34a', padding: '4px 12px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700 }}>¡APROBADA!</span>}
                            {req.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => cancelRequest(req)}
                                style={{ background: '#fff1f0', color: '#cf1322', border: '1px solid #fecaca', padding: '5px 10px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}
                              >
                                Cancelar
                              </button>
                            )}
                          </div>
                        </div>

                        {step !== -1 && (
                          <div style={{ position: 'relative', marginTop: '0.75rem', padding: '0 6px' }}>
                            <div style={{ position: 'absolute', top: '12px', left: '24px', right: '24px', height: '2px', backgroundColor: '#e2e8f0', zIndex: 0 }}>
                              <div style={{ width: `${progressPercent}%`, height: '100%', backgroundColor: '#10b981', transition: 'width 0.4s ease' }} />
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
                              {[{ num: 1, label: 'Recibida' }, { num: 2, label: 'Revisión' }, { num: 3, label: 'Entrevista' }, { num: 4, label: 'Aprobada' }].map((s) => (
                                <div key={s.num} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                                  <div style={{ backgroundColor: step >= s.num ? '#10b981' : '#fff', color: step >= s.num ? '#fff' : '#cbd5e1', border: `2px solid ${step >= s.num ? '#10b981' : '#e2e8f0'}`, borderRadius: '50%', width: '26px', height: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {step > s.num ? <CheckCircle2 size={15} /> : (step === s.num ? <Clock size={14} /> : <Circle size={10} fill="currentColor" />)}
                                  </div>
                                  <span style={{ fontSize: '0.72rem', fontWeight: step >= s.num ? 600 : 500, color: step >= s.num ? '#334155' : '#94a3b8' }}>{s.label}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* BÓVEDA DE DOCUMENTOS (UI lista para futura integración legal) */}
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#334155', marginBottom: '1rem' }}>Mis Documentos / Contratos</h2>
              <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {myRequests.some(r => r.status === 'approved') && (
                    <div style={{ border: '1px solid var(--primary-orange)', borderRadius: '10px', padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', backgroundColor: 'var(--primary-orange-light)' }}>
                      <div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary-orange)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Edit3 size={15} /> Contrato de Adopción
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '3px' }}>Firma digital próximamente</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLegalNoticeModal({
                          title: 'Contrato Digital de Adopción',
                          body: 'La firma electrónica legal dentro de la plataforma se habilitará próximamente. Por el momento, el equipo de la fundación te entregará el contrato físico el día de la entrevista/entrega.'
                        })}
                        style={{ backgroundColor: 'var(--primary-orange)', border: 'none', padding: '7px 12px', borderRadius: '8px', color: 'white', cursor: 'pointer', fontWeight: 600, fontSize: '0.78rem', fontFamily: 'inherit', flexShrink: 0 }}
                      >
                        Ver estado
                      </button>
                    </div>
                  )}

                  <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', backgroundColor: '#f8fafc' }}>
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>Identificación Oficial</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>Validación presencial en entrevista</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLegalNoticeModal({
                        title: 'Verificación de Identidad',
                        body: 'La carga digital de documentos oficiales con resguardo legal estará disponible en una próxima actualización. Por ahora solo deberás mostrar una identificación oficial al equipo del refugio durante tu entrevista.'
                      })}
                      style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', padding: '6px 10px', borderRadius: '8px', color: '#475569', cursor: 'pointer', display: 'flex', gap: '6px', alignItems: 'center', fontSize: '0.76rem', fontWeight: 600, fontFamily: 'inherit', flexShrink: 0 }}
                    >
                      <FileUp size={14} /> Info
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- HUELLITA MATCH VIEW --- */}
        {currentView === 'match' && (
          <div className={matchStyles.matchContainer}>
            {matchDogs.length > 0 ? (
              <div className={matchStyles.cardsWrapper}>
                {[...matchDogs].reverse().map((dog) => (
                  <SwipeCard
                    key={dog.id}
                    dog={dog}
                    onSwipe={handleSwipe}
                    onInfo={(d) => setSelectedDog(d)}
                  />
                ))}
              </div>
            ) : (
              <div className={matchStyles.emptyState}>
                <Dog size={48} color="#cbd5e1" style={{ marginBottom: '1rem' }} />
                <h2>¡Has visto a todos los compatibles!</h2>
                <p>Puedes volver a cargar recomendaciones o ajustar tus preferencias de hogar.</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center' }}>
                  <button type="button" onClick={() => loadAIRecommendations(session?.user?.id)}>Volver a cargar recomendaciones</button>
                  <button type="button" onClick={() => router.push('/mi-cuenta/onboarding?edit=true')} style={{ marginTop: '0.5rem', backgroundColor: 'transparent', border: '1px solid var(--primary-orange)', color: 'var(--primary-orange)' }}>
                    Actualizar mis preferencias
                  </button>
                </div>
              </div>
            )}

            {matchDogs.length > 0 && (
              <div className={matchStyles.actionButtons}>
                <button type="button" aria-label="Pasar" className={`${matchStyles.swipeBtn} ${matchStyles.btnNope}`} onClick={() => handleSwipe('left', matchDogs[0].id)}>
                  <X size={28} strokeWidth={3} />
                </button>
                <button type="button" aria-label="Guardar en favoritos" className={`${matchStyles.swipeBtn} ${matchStyles.btnLike}`} onClick={() => handleSwipe('right', matchDogs[0].id)}>
                  <Heart size={28} strokeWidth={3} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* --- FAVORITOS VIEW --- */}
        {currentView === 'favorites' && (
          <div>
            {favoriteDogs.length === 0 ? (
              <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1', borderRadius: '14px', background: '#fff' }}>
                Aún no tienes perritos favoritos. ¡Ve a Huellita Match para descubrir a tu compañero ideal!
              </div>
            ) : (
              <div className={styles.catalogGrid}>
                {favoriteDogs.filter(f => f.dogs).map(fav => {
                  const hasActiveReq = myRequests.some(r => r.dog_id === fav.dogs.id && r.status !== 'rejected');
                  return (
                    <div key={fav.id || fav.dog_id} style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden', position: 'relative', display: 'flex', flexDirection: 'column' }}>
                      <button
                        type="button"
                        aria-label={`Quitar a ${fav.dogs.name} de favoritos`}
                        onClick={() => removeFavorite(fav.id, fav.dogs.id)}
                        style={{ position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(255,255,255,0.92)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--urgent-red)', boxShadow: '0 2px 6px rgba(0,0,0,0.18)', zIndex: 2 }}
                      >
                        <X size={16} />
                      </button>
                      <img
                        src={fav.dogs.photo_url || DEFAULT_DOG_IMAGE}
                        alt={fav.dogs.name}
                        onError={handleDogImageError}
                        onClick={() => setSelectedDog(fav.dogs)}
                        style={{ width: '100%', height: '190px', objectFit: 'cover', objectPosition: 'center 20%', cursor: 'pointer' }}
                      />
                      <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 0.25rem 0' }}>{fav.dogs.name}</h3>
                        <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0 0 0.85rem 0' }}>
                          {fav.dogs.breed || 'Mestizo'} · {formatDogAge(fav.dogs.age_months)}
                        </p>
                        <div style={{ marginTop: 'auto' }}>
                          {fav.dogs.is_adopted ? (
                            <button type="button" disabled style={{ width: '100%', backgroundColor: '#ecfdf5', color: '#047857', border: 'none', padding: '0.6rem', borderRadius: '8px', fontWeight: 600, fontFamily: 'inherit' }}>
                              ✓ Ya fue adoptado
                            </button>
                          ) : hasActiveReq ? (
                            <button type="button" disabled style={{ width: '100%', backgroundColor: '#fef3c7', color: '#b45309', border: 'none', padding: '0.6rem', borderRadius: '8px', fontWeight: 600, cursor: 'not-allowed', fontFamily: 'inherit' }}>
                              Solicitud en Proceso
                            </button>
                          ) : (
                            <button type="button" onClick={() => requestAdoption(fav.dogs.id)} style={{ width: '100%', backgroundColor: 'var(--primary-orange)', color: 'white', border: 'none', padding: '0.6rem', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                              Solicitar Adopción
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* --- CATALOG VIEW --- */}
        {currentView === 'catalog' && (
          <div>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1.5rem', background: '#fff', padding: '0.85rem 1rem', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 200px' }}>
                <Search size={17} color="#94a3b8" />
                <input
                  type="text"
                  placeholder="Buscar por nombre o raza..."
                  value={catalogSearch}
                  onChange={e => setCatalogSearch(e.target.value)}
                  style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.9rem', fontFamily: 'inherit' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { id: 'todos', label: 'Todos' },
                  { id: 'pequeno', label: 'Pequeños' },
                  { id: 'mediano', label: 'Medianos' },
                  { id: 'grande', label: 'Grandes' },
                ].map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCatalogSize(t.id)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      border: catalogSize === t.id ? '1px solid var(--primary-orange)' : '1px solid #e2e8f0',
                      background: catalogSize === t.id ? 'var(--primary-orange-light)' : '#f8fafc',
                      color: catalogSize === t.id ? 'var(--primary-orange)' : '#64748b',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCatalogOnlyAvailable(v => !v)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '999px',
                    border: catalogOnlyAvailable ? '1px solid #10b981' : '1px solid #e2e8f0',
                    background: catalogOnlyAvailable ? '#ecfdf5' : '#f8fafc',
                    color: catalogOnlyAvailable ? '#047857' : '#64748b',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  {catalogOnlyAvailable ? '✓ Disponibles' : 'Ver todos'}
                </button>
              </div>
            </div>

            {filteredCatalogDogs.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b', background: '#fff', borderRadius: '14px', border: '1px dashed #cbd5e1' }}>
                No se encontraron perritos con esos filtros.
              </div>
            ) : (
              <div className={styles.catalogGrid}>
                {filteredCatalogDogs.map(dog => {
                  const hasActiveRequest = myRequests.some(r => r.dog_id === dog.id && r.status !== 'rejected');
                  return (
                    <div key={dog.id} style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                      <img
                        src={dog.photo_url || DEFAULT_DOG_IMAGE}
                        alt={dog.name}
                        onError={handleDogImageError}
                        onClick={() => setSelectedDog(dog)}
                        style={{ width: '100%', height: '190px', objectFit: 'cover', objectPosition: 'center 20%', backgroundColor: '#f1f5f9', cursor: 'pointer' }}
                      />
                      <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 0.4rem 0' }}>{dog.name}</h3>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
                          {dog.size && <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '12px', backgroundColor: '#f1f5f9', color: '#475569' }}>{dog.size}</span>}
                          <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '12px', backgroundColor: '#f8fafc', color: '#64748b' }}>{formatDogAge(dog.age_months)}</span>
                          {dog.is_adopted && <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '12px', backgroundColor: '#ecfdf5', color: '#047857', fontWeight: 700 }}>✓ Adoptado</span>}
                        </div>
                        <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0 0 1rem 0' }}><strong>Raza:</strong> {dog.breed || 'Mestizo'}</p>

                        <div style={{ marginTop: 'auto', display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => setSelectedDog(dog)}
                            style={{ flex: 1, backgroundColor: '#f8fafc', color: '#475569', border: '1px solid #cbd5e1', padding: '0.6rem', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit' }}
                          >
                            Ver Ficha
                          </button>
                          {!dog.is_adopted && (
                            hasActiveRequest ? (
                              <span style={{ flex: 1, fontSize: '0.76rem', color: '#b45309', backgroundColor: '#fef3c7', borderRadius: '8px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.5rem 6px', textAlign: 'center' }}>
                                En trámite
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => requestAdoption(dog.id)}
                                style={{ flex: 1, backgroundColor: 'var(--primary-orange)', color: 'white', border: 'none', padding: '0.6rem', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit' }}
                              >
                                Adoptar
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* --- EVENTS VIEW --- */}
        {currentView === 'events' && (
          <div>
            {upcomingEvents.length === 0 ? (
              <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1', borderRadius: '14px', background: '#fff' }}>
                <Calendar size={42} color="#cbd5e1" style={{ margin: '0 auto 0.75rem' }} />
                <p>No hay ferias o eventos programados en este momento.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem' }}>
                {upcomingEvents.map(ev => (
                  <div key={ev.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', alignSelf: 'flex-start', background: 'var(--primary-orange-light)', color: 'var(--primary-orange)', padding: '4px 10px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700 }}>
                      <Calendar size={13} /> {formatDateES(ev.event_date)}
                    </div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>{ev.title}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.86rem', color: '#64748b' }}>
                      <MapPin size={15} color="var(--primary-orange)" /> {ev.location}
                    </div>
                    {ev.description && <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.5, margin: 0 }}>{ev.description}</p>}
                    {ev.event_dogs && ev.event_dogs.length > 0 && (
                      <div style={{ marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                        <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#64748b', marginBottom: '6px' }}>Perritos que asistirán:</div>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {ev.event_dogs.map((ed: any) => (
                            <span key={ed.dog_id} style={{ fontSize: '0.76rem', background: '#f8fafc', border: '1px solid #e2e8f0', padding: '3px 9px', borderRadius: '999px', color: '#334155', fontWeight: 600 }}>
                              🐶 {ed.dogs?.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* --- CHAT VIEW --- */}
        {currentView === 'chat' && (
          <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '16px', display: 'flex', flexDirection: 'column', height: 'min(620px, calc(100dvh - 220px))', minHeight: '420px', overflow: 'hidden' }}>
            <div style={{ backgroundColor: 'var(--primary-orange)', padding: '0.9rem 1.25rem', color: 'white', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bot size={20} /> Huellitas AI
            </div>
            <div style={{ flexGrow: 1, padding: '1.25rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {messages.map((msg, i) => (
                <div key={i} style={{ alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%', display: 'flex', gap: '10px' }}>
                  {msg.role === 'ai' && (
                    <div style={{ width: 32, height: 32, borderRadius: '50%', backgroundColor: 'var(--primary-orange-light)', color: 'var(--primary-orange)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Bot size={17} />
                    </div>
                  )}
                  <div style={{ backgroundColor: msg.role === 'user' ? 'var(--primary-orange)' : '#f1f5f9', color: msg.role === 'user' ? 'white' : '#334155', padding: '0.75rem 1rem', borderRadius: '14px', fontSize: '0.93rem', lineHeight: 1.45 }}>
                    {renderChatMessage(msg.content)}
                  </div>
                </div>
              ))}
              {isTyping && <div style={{ fontSize: '0.85rem', color: '#94a3b8', fontStyle: 'italic' }}>Huellitas AI está escribiendo...</div>}
            </div>
            <div style={{ padding: '0.85rem 1rem', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '10px', backgroundColor: '#f8fafc', alignItems: 'center' }}>
              <input
                type="text"
                value={inputMessage}
                onChange={e => setInputMessage(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage()}
                placeholder="Escribe tu mensaje..."
                style={{ flexGrow: 1, padding: '0.7rem 1rem', borderRadius: '24px', border: '1px solid #cbd5e1', outline: 'none', fontSize: '0.93rem', fontFamily: 'inherit', minWidth: 0 }}
              />
              <button
                type="button"
                aria-label="Enviar mensaje"
                onClick={sendMessage}
                disabled={isTyping}
                style={{ backgroundColor: 'var(--primary-orange)', border: 'none', color: 'white', width: '42px', height: '42px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
              >
                <Send size={17} />
              </button>
            </div>
          </div>
        )}

        {/* --- PROFILE VIEW --- */}
        {currentView === 'profile' && (
          <div style={{ maxWidth: '620px', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e293b', marginBottom: '1.25rem' }}>Datos de tu Cuenta</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#475569', marginBottom: '0.4rem' }}>Nombre Completo</label>
                  <input type="text" value={fullNameInput} onChange={e => setFullNameInput(e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none', fontFamily: 'inherit' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#475569', marginBottom: '0.4rem' }}>Correo Electrónico (No modificable)</label>
                  <input type="email" value={userEmail} readOnly style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#94a3b8', fontFamily: 'inherit' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#475569', marginBottom: '0.4rem' }}>Nueva Contraseña (opcional)</label>
                    <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Mínimo 6 caracteres" style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none', fontFamily: 'inherit' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#475569', marginBottom: '0.4rem' }}>Confirmar Contraseña</label>
                    <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Repite tu contraseña" style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none', fontFamily: 'inherit' }} />
                  </div>
                </div>
                <button type="button" onClick={updateProfile} style={{ backgroundColor: 'var(--primary-orange)', color: 'white', border: 'none', padding: '0.85rem', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', marginTop: '0.25rem' }}>
                  Guardar Cambios
                </button>
              </div>
            </div>

            <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e293b', margin: '0 0 0.25rem' }}>Preferencias de Huellita Match AI</h3>
                <p style={{ fontSize: '0.86rem', color: '#64748b', margin: 0 }}>¿Cambió tu hogar o estilo de vida? Recalcula tus recomendaciones.</p>
              </div>
              <Link
                href="/mi-cuenta/onboarding?edit=true"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '0.7rem 1.15rem', borderRadius: '10px', border: '1px solid var(--primary-orange)', color: 'var(--primary-orange)', fontWeight: 700, fontSize: '0.86rem', textDecoration: 'none' }}
              >
                <SlidersHorizontal size={16} /> Editar Preferencias
              </Link>
            </div>
          </div>
        )}

        {/* --- DOG INFO MODAL --- */}
        {selectedDog && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setSelectedDog(null)}
            style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backdropFilter: 'blur(4px)' }}
          >
            <div
              onClick={e => e.stopPropagation()}
              style={{ backgroundColor: 'white', borderRadius: '20px', width: '100%', maxWidth: '460px', maxHeight: '90dvh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}
            >
              <div style={{ position: 'relative', height: '240px', backgroundColor: '#f8fafc' }}>
                <button
                  type="button"
                  aria-label="Cerrar ficha"
                  onClick={() => setSelectedDog(null)}
                  style={{ position: 'absolute', top: '12px', right: '12px', backgroundColor: 'rgba(255,255,255,0.92)', border: 'none', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10, boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}
                >
                  <X size={20} color="#334155" />
                </button>
                <img
                  src={selectedDog.photo_url || DEFAULT_DOG_IMAGE}
                  alt={selectedDog.name}
                  onError={handleDogImageError}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%' }}
                />
              </div>
              <div style={{ padding: '1.5rem' }}>
                <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1e293b', margin: '0 0 1.25rem 0', textAlign: 'center' }}>{selectedDog.name}</h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.6rem', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ color: '#64748b', fontSize: '0.88rem', fontWeight: 600 }}>Edad</span>
                    <span style={{ color: '#334155', fontWeight: 700 }}>{formatDogAge(selectedDog.age_months)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.6rem', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ color: '#64748b', fontSize: '0.88rem', fontWeight: 600 }}>Raza</span>
                    <span style={{ color: '#334155', fontWeight: 700 }}>{selectedDog.breed || 'Mestizo'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.6rem', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ color: '#64748b', fontSize: '0.88rem', fontWeight: 600 }}>Temperamento</span>
                    <span style={{ color: '#334155', fontWeight: 700 }}>{selectedDog.temperament || 'Amigable'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.6rem', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ color: '#64748b', fontSize: '0.88rem', fontWeight: 600 }}>Energía</span>
                    <span style={{ backgroundColor: 'var(--primary-orange-light)', color: 'var(--primary-orange)', padding: '3px 10px', borderRadius: '12px', fontSize: '0.82rem', fontWeight: 700 }}>{selectedDog.energy_level || 'Moderado'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.6rem', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ color: '#64748b', fontSize: '0.88rem', fontWeight: 600 }}>Tamaño</span>
                    <span style={{ color: '#334155', fontWeight: 700 }}>{selectedDog.size || 'Mediano'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#64748b', fontSize: '0.88rem', fontWeight: 600 }}>Apto para niños</span>
                    <span style={{ color: selectedDog.good_with_kids ? '#10b981' : '#ef4444', fontWeight: 700 }}>{selectedDog.good_with_kids ? 'Sí' : 'No'}</span>
                  </div>
                </div>

                <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem' }}>
                  {selectedDog.is_adopted ? (
                    <div style={{ width: '100%', textAlign: 'center', padding: '0.85rem', background: '#ecfdf5', color: '#047857', borderRadius: '12px', fontWeight: 700 }}>
                      ✓ Este perrito ya fue adoptado
                    </div>
                  ) : myRequests.some(r => r.dog_id === selectedDog.id && r.status !== 'rejected') ? (
                    <div style={{ width: '100%', textAlign: 'center', padding: '0.85rem', background: '#fef3c7', color: '#b45309', borderRadius: '12px', fontWeight: 700 }}>
                      Ya tienes una solicitud en trámite
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => requestAdoption(selectedDog.id)}
                      style={{ width: '100%', padding: '0.9rem', backgroundColor: 'var(--primary-orange)', color: 'white', border: 'none', borderRadius: '12px', fontSize: '0.95rem', fontWeight: 700, cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', fontFamily: 'inherit' }}
                    >
                      <Heart size={18} fill="currentColor" /> Solicitar Adopción
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- LEGAL / DOCUMENTS PLACEHOLDER MODAL --- */}
        {legalNoticeModal && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setLegalNoticeModal(null)}
            style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backdropFilter: 'blur(4px)' }}
          >
            <div onClick={e => e.stopPropagation()} style={{ backgroundColor: 'white', borderRadius: '20px', padding: '1.75rem', width: '100%', maxWidth: '440px', boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.85rem' }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--primary-orange-light)', color: 'var(--primary-orange)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <ShieldAlert size={20} />
                </div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#1e293b' }}>{legalNoticeModal.title}</h3>
              </div>
              <p style={{ fontSize: '0.92rem', color: '#475569', lineHeight: 1.55, marginBottom: '1.5rem' }}>
                {legalNoticeModal.body}
              </p>
              <button
                type="button"
                onClick={() => setLegalNoticeModal(null)}
                style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: 'none', background: 'var(--primary-orange)', color: 'white', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
