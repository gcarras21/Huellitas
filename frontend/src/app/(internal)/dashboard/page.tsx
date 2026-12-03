'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import { Syringe, Bug, Activity, Heart, Dog, Home, ClipboardList, Calendar, CheckCircle2 } from 'lucide-react';
import {
  DEFAULT_DOG_IMAGE,
  formatDateES,
  getGreeting,
  getRequestStatusMeta,
  handleDogImageError,
  isPastDate,
} from '@/lib/formatters';

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');

  // Stats
  const [totalDogs, setTotalDogs] = useState(0);
  const [availableDogs, setAvailableDogs] = useState(0);
  const [adoptedDogs, setAdoptedDogs] = useState(0);
  const [fosterDogs, setFosterDogs] = useState(0);
  const [pendingAppsCount, setPendingAppsCount] = useState(0);

  // Lists
  const [recentApps, setRecentApps] = useState<any[]>([]);
  const [upcomingMeds, setUpcomingMeds] = useState<any[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [pendingFollowups, setPendingFollowups] = useState<any[]>([]);

  useEffect(() => {
    async function fetchData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: prof } = await supabase.from('profiles').select('full_name').eq('id', session.user.id).single();
        if (prof && prof.full_name) {
          setUserName(prof.full_name.split(' ')[0]);
        }
      }

      const [dogsRes, appsRes, pendingCountRes, medRes, eventsRes, followupsRes] = await Promise.all([
        supabase.from('dogs').select('id, is_adopted, foster_home_id'),
        supabase.from('adoption_requests').select('*, dogs(name, photo_url), profiles(full_name)').order('created_at', { ascending: false }).limit(4),
        supabase.from('adoption_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('medical_records').select('*, dogs(name, photo_url)').not('next_due_date', 'is', null).order('next_due_date', { ascending: true }).limit(5),
        supabase.from('events').select('id, title, event_date, location, status').eq('status', 'upcoming').order('event_date', { ascending: true }).limit(3),
        supabase.from('post_adoption_followups').select('id, scheduled_date, status, notes').eq('status', 'pending').order('scheduled_date', { ascending: true }).limit(3),
      ]);

      if (dogsRes.data) {
        setTotalDogs(dogsRes.data.length);
        setAvailableDogs(dogsRes.data.filter(d => !d.is_adopted).length);
        setAdoptedDogs(dogsRes.data.filter(d => d.is_adopted).length);
        setFosterDogs(dogsRes.data.filter(d => d.foster_home_id !== null && !d.is_adopted).length);
      }

      if (appsRes.data) setRecentApps(appsRes.data);
      setPendingAppsCount(pendingCountRes.count || 0);
      if (medRes.data) setUpcomingMeds(medRes.data);
      if (eventsRes.data) setUpcomingEvents(eventsRes.data);
      if (followupsRes.data) setPendingFollowups(followupsRes.data);

      setLoading(false);
    }
    fetchData();
  }, []);

  const getMedIcon = (type: string) => {
    if (type === 'vaccine') return <Syringe size={16} />;
    if (type === 'deworming') return <Bug size={16} />;
    return <Activity size={16} />;
  };
  const translateType = (type: string) => {
    if (type === 'vaccine') return 'Vacuna';
    if (type === 'deworming') return 'Desparasitación';
    if (type === 'surgery') return 'Cirugía';
    return 'Revisión';
  };

  return (
    <>
      <div className="greeting" style={{ marginBottom: '1.75rem' }}>
        <h1 className="page-title" style={{ margin: 0 }}>
          {getGreeting().replace('!', '')}{userName ? `, ${userName}` : ''}! 👋
        </h1>
        <p className="page-subtitle" style={{ margin: '4px 0 0 0' }}>
          Este es el resumen operativo de lo más importante hoy.
        </p>
      </div>

      <div className="bento-grid">
        {/* 1. Urgent Items (Medical Deadlines) */}
        <div className="bento-card col-span-3">
          <div className="bento-title">
            🚨 TAREAS MÉDICAS PRÓXIMAS{' '}
            <span className="tag-urgent" style={{ marginLeft: '8px' }}>
              {upcomingMeds.length} pendientes
            </span>
          </div>

          <div className="urgent-scroll">
            {loading ? (
              <div style={{ display: 'flex', gap: '1rem', width: '100%' }}>
                {[1, 2, 3].map(i => (
                  <div key={i} className="skeleton-box" style={{ minWidth: '185px', height: '210px' }} />
                ))}
              </div>
            ) : upcomingMeds.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', padding: '1rem' }}>
                No hay citas médicas ni vacunas próximas. ¡Excelente trabajo!
              </p>
            ) : (
              upcomingMeds.map((med) => {
                const overdue = isPastDate(med.next_due_date);
                return (
                  <div key={med.id} className="dog-card-mini">
                    <img
                      src={med.dogs?.photo_url || DEFAULT_DOG_IMAGE}
                      alt={med.dogs?.name || 'Perrito'}
                      onError={handleDogImageError}
                      style={{ width: '100%', height: 105, borderRadius: 8, objectFit: 'cover', objectPosition: 'center 20%', backgroundColor: '#f8fafc' }}
                    />
                    <div className="dog-info" style={{ marginTop: '0.5rem', gap: '4px' }}>
                      <h4 style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{med.dogs?.name || 'Perrito'}</h4>
                      <span
                        className="tag-urgent"
                        style={{
                          backgroundColor: overdue ? '#fff1f0' : '#fff7e6',
                          color: overdue ? '#cf1322' : '#d46b08',
                          flexShrink: 0,
                        }}
                      >
                        {overdue ? 'VENCIDA' : 'PRÓXIMA'}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {getMedIcon(med.record_type)} <b>{translateType(med.record_type)}</b>
                    </p>
                    <p style={{ fontSize: '0.74rem', color: overdue ? '#cf1322' : 'var(--text-muted)', marginTop: '2px' }}>
                      {formatDateES(med.next_due_date, { short: true, includeYear: true })}
                    </p>
                    <div style={{ display: 'flex', gap: 4, marginTop: 'auto', paddingTop: '8px' }}>
                      <Link href="/health" className="btn-outline" style={{ width: '100%', textAlign: 'center', display: 'block' }}>
                        Abrir Expediente
                      </Link>
                    </div>
                  </div>
                );
              })
            )}

            {pendingAppsCount > 0 && (
              <div className="dog-card-mini" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', borderStyle: 'dashed', minWidth: '175px', backgroundColor: '#fffaf5', borderColor: '#ffc069' }}>
                <div style={{ color: 'var(--primary-orange)', marginBottom: 8 }}><ClipboardList size={24} /></div>
                <h4 style={{ fontSize: '1rem' }}>
                  {pendingAppsCount} {pendingAppsCount === 1 ? 'Solicitud' : 'Solicitudes'}<br />Nuevas
                </h4>
                <p style={{ color: 'var(--urgent-red)', fontSize: '0.8rem', marginTop: '4px' }}>Pendientes de revisión</p>
                <Link
                  href="/solicitudes"
                  className="btn-outline"
                  style={{ width: '100%', marginTop: 12, textAlign: 'center', borderColor: 'var(--primary-orange)', color: 'var(--primary-orange)' }}
                >
                  Ir a Solicitudes
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* 2. Agenda de Eventos y Seguimientos (sin duplicar citas médicas) */}
        <div className="bento-card col-span-1">
          <div className="bento-title">📅 AGENDA Y SEGUIMIENTOS</div>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="skeleton-box" style={{ height: '48px' }} />
              <div className="skeleton-box" style={{ height: '48px' }} />
            </div>
          ) : (
            <>
              {upcomingEvents.map(ev => (
                <div className="list-item" key={`ev-${ev.id}`}>
                  <div className="list-item-left">
                    <div className="icon-box purple"><Calendar size={16} /></div>
                    <div>
                      <div className="list-item-title">{ev.title}</div>
                      <div className="list-item-subtitle">{ev.location || 'Evento de la fundación'}</div>
                    </div>
                  </div>
                  <div className="list-item-right" style={{ fontSize: '0.72rem', fontWeight: 600, color: isPastDate(ev.event_date) ? '#cf1322' : 'var(--text-muted)' }}>
                    {formatDateES(ev.event_date, { short: true })}
                  </div>
                </div>
              ))}
              {pendingFollowups.map(f => (
                <div className="list-item" key={`f-${f.id}`}>
                  <div className="list-item-left">
                    <div className="icon-box green"><CheckCircle2 size={16} /></div>
                    <div>
                      <div className="list-item-title">Seguimiento Post-Adopción</div>
                      <div className="list-item-subtitle">{(f.notes || 'Visita programada').slice(0, 32)}</div>
                    </div>
                  </div>
                  <div className="list-item-right" style={{ fontSize: '0.72rem', fontWeight: 600, color: isPastDate(f.scheduled_date) ? '#cf1322' : '#d46b08' }}>
                    {formatDateES(f.scheduled_date, { short: true })}
                  </div>
                </div>
              ))}
              {upcomingEvents.length === 0 && pendingFollowups.length === 0 && (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>
                  No hay eventos ni seguimientos pendientes.
                </div>
              )}
            </>
          )}
          <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '0.75rem' }}>
            <Link href="/events" className="btn-outline" style={{ flex: 1, textAlign: 'center' }}>Eventos</Link>
            <Link href="/seguimiento" className="btn-outline" style={{ flex: 1, textAlign: 'center' }}>Seguimientos</Link>
          </div>
        </div>

        {/* 3. Solicitudes Recientes */}
        <div className="bento-card col-span-1">
          <div className="bento-title">📝 SOLICITUDES RECIENTES</div>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="skeleton-box" style={{ height: '48px' }} />
              <div className="skeleton-box" style={{ height: '48px' }} />
            </div>
          ) : (
            <>
              {recentApps.map((app) => {
                const statusMeta = getRequestStatusMeta(app.status);
                return (
                  <div className="list-item" key={app.id}>
                    <div className="list-item-left">
                      <img
                        src={app.dogs?.photo_url || DEFAULT_DOG_IMAGE}
                        alt={app.dogs?.name || 'Perrito'}
                        onError={handleDogImageError}
                        style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center 20%', flexShrink: 0 }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div className="list-item-title">{app.dogs?.name || 'Desconocido'}</div>
                        <div className="list-item-subtitle" style={{ fontSize: '0.72rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '130px' }}>
                          Por: {app.profiles?.full_name || 'Usuario'}
                        </div>
                      </div>
                    </div>
                    <div style={{
                      fontSize: '0.68rem',
                      padding: '4px 8px',
                      borderRadius: 12,
                      fontWeight: 700,
                      backgroundColor: statusMeta.bg,
                      color: statusMeta.color,
                      textTransform: 'uppercase',
                      whiteSpace: 'nowrap',
                    }}>
                      {statusMeta.label}
                    </div>
                  </div>
                );
              })}
              {recentApps.length === 0 && (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>
                  No hay solicitudes registradas.
                </div>
              )}
            </>
          )}
          <Link href="/solicitudes" className="btn-outline" style={{ marginTop: 'auto', width: '100%', textAlign: 'center', display: 'block' }}>
            Ver todas
          </Link>
        </div>

        {/* 4. Refugio */}
        <div className="bento-card col-span-1">
          <div className="bento-title">🏠 VISTA DEL REFUGIO</div>
          {loading ? (
            <div className="stats-grid">
              {[1, 2, 3, 4].map(i => <div key={i} className="skeleton-box" style={{ height: '72px' }} />)}
            </div>
          ) : (
            <div className="stats-grid">
              <div className="stat-box">
                <div className="icon-box purple"><Dog size={16} /></div>
                <div>
                  <h3>{totalDogs}</h3><p>Total en BD</p>
                </div>
              </div>
              <div className="stat-box">
                <div className="icon-box orange"><Heart size={16} /></div>
                <div>
                  <h3>{availableDogs}</h3><p>Disponibles</p>
                </div>
              </div>
              <div className="stat-box">
                <div className="icon-box green"><Home size={16} /></div>
                <div>
                  <h3>{fosterDogs}</h3><p>Casas Puente</p>
                </div>
              </div>
              <div className="stat-box">
                <div className="icon-box" style={{ background: '#e6f4ff', color: '#0958d9' }}><CheckCircle2 size={16} /></div>
                <div>
                  <h3>{adoptedDogs}</h3><p>Adoptados</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
