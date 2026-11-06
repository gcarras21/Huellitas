'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Calendar, Phone, Home, Plus, CheckCircle2, Clock, User, X } from 'lucide-react';

export default function SeguimientoPostAdopcion() {
  const [followups, setFollowups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [approvedRequests, setApprovedRequests] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    adoption_request_id: '',
    scheduled_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: ''
  });

  const loadFollowups = async () => {
    const { data } = await supabase
      .from('post_adoption_followups')
      .select(`
        *,
        adoption_requests (
          dogs (name, photo_url),
          profiles (full_name, id)
        )
      `)
      .order('scheduled_date', { ascending: true });
    if (data) setFollowups(data);
    setLoading(false);
  };

  const loadApprovedRequests = async () => {
    const { data } = await supabase
      .from('adoption_requests')
      .select(`
        id,
        status,
        dogs (name),
        profiles (full_name)
      `)
      .order('created_at', { ascending: false });

    if (data && data.length > 0) {
      setApprovedRequests(data);
      if (!formData.adoption_request_id) {
        setFormData(prev => ({ ...prev, adoption_request_id: data[0].id }));
      }
    }
  };

  useEffect(() => {
    loadFollowups();
    loadApprovedRequests();
  }, []);

  const markCompleted = async (id: string) => {
    await supabase.from('post_adoption_followups').update({ status: 'completed' }).eq('id', id);
    setFollowups(prev => prev.map(f => f.id === id ? { ...f, status: 'completed' } : f));
  };

  const handleCreateFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.adoption_request_id || !formData.scheduled_date) {
      alert("Por favor selecciona una adopción y una fecha.");
      return;
    }

    const { error } = await supabase.from('post_adoption_followups').insert([{
      adoption_request_id: formData.adoption_request_id,
      scheduled_date: formData.scheduled_date,
      status: 'pending',
      notes: formData.notes || 'Seguimiento de control post-adopción.'
    }]);

    if (error) {
      alert("Error al programar seguimiento: " + error.message);
    } else {
      setIsModalOpen(false);
      setFormData({
        adoption_request_id: approvedRequests[0]?.id || '',
        scheduled_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        notes: ''
      });
      loadFollowups();
    }
  };

  if (loading) return <div style={{padding: '2rem'}}>Cargando seguimientos...</div>;

  return (
    <div style={{padding: '1.5rem', maxWidth: '1200px'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem'}}>
        <div>
          <h1 style={{fontSize: '1.8rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.25rem'}}>Seguimiento Post-Adopción</h1>
          <p style={{color: '#64748b', fontSize: '0.95rem'}}>Bitácora de llamadas y visitas a los perritos en sus nuevos hogares.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          style={{backgroundColor: 'var(--primary-orange)', color: 'white', border: 'none', padding: '0.75rem 1.25rem', borderRadius: '8px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem'}}
        >
          <Plus size={18} /> Agendar Visita
        </button>
      </div>

      <div style={{display: 'grid', gap: '1.25rem'}}>
        {followups.map(f => (
          <div key={f.id} style={{backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', boxShadow: '0 2px 8px rgba(0,0,0,0.02)'}}>
            <div style={{display: 'flex', gap: '1rem', alignItems: 'center', minWidth: '240px'}}>
              <img 
                src={f.adoption_requests?.dogs?.photo_url || "https://images.unsplash.com/photo-1543466835-00a7907e9de1?q=80&w=600&auto=format&fit=crop"} 
                style={{width: 54, height: 54, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, backgroundColor: '#f1f5f9'}} 
              />
              <div>
                <h3 style={{fontSize: '1.15rem', fontWeight: 700, margin: '0 0 4px', color: '#1e293b'}}>{f.adoption_requests?.dogs?.name || 'Perrito en seguimiento'}</h3>
                <div style={{fontSize: '0.85rem', color: '#64748b', display: 'flex', gap: '12px', flexWrap: 'wrap'}}>
                  <span style={{display: 'flex', alignItems: 'center', gap: '4px'}}><User size={14}/> {f.adoption_requests?.profiles?.full_name || 'Adoptante'}</span>
                  <span style={{display: 'flex', alignItems: 'center', gap: '4px', color: f.status === 'completed' ? '#10b981' : '#f59e0b', fontWeight: 600}}><Calendar size={14}/> {f.scheduled_date}</span>
                </div>
                <p style={{fontSize: '0.88rem', color: '#475569', marginTop: '6px'}}>
                  {f.notes || 'Llamada de seguimiento rutinaria.'}
                </p>
              </div>
            </div>
            <div>
              {f.status === 'completed' ? (
                <div style={{display: 'flex', alignItems: 'center', gap: '6px', color: '#10b981', fontWeight: 600, padding: '6px 14px', backgroundColor: '#dcfce7', borderRadius: '30px', fontSize: '0.85rem'}}>
                  <CheckCircle2 size={16}/> Completado
                </div>
              ) : (
                <button onClick={() => markCompleted(f.id)} style={{backgroundColor: 'white', border: '1px solid #cbd5e1', padding: '8px 16px', borderRadius: '30px', fontWeight: 600, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', transition: 'all 0.2s'}}>
                  <Clock size={16}/> Marcar Completado
                </button>
              )}
            </div>
          </div>
        ))}
        {followups.length === 0 && (
          <div style={{padding: '3rem', textAlign: 'center', color: '#64748b', backgroundColor: 'white', borderRadius: '12px', border: '1px dashed #cbd5e1'}}>
            No hay seguimientos agendados por el momento.<br/>
            Al aprobar adopciones en Solicitudes, se programarán automáticamente aquí.
          </div>
        )}
      </div>

      {/* Modal Agendar Visita */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '2rem',
            maxWidth: '500px',
            width: '100%',
            boxShadow: '0 20px 40px rgba(0,0,0,0.15)'
          }}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
              <h2 style={{fontSize: '1.3rem', fontWeight: 700, margin: 0, color: '#1e293b'}}>Agendar Seguimiento</h2>
              <button onClick={() => setIsModalOpen(false)} style={{background: 'none', border: 'none', cursor: 'pointer', color: '#64748b'}}><X size={20}/></button>
            </div>

            <form onSubmit={handleCreateFollowup} style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
              <div>
                <label style={{display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px', color: '#475569'}}>Caso de Adopción *</label>
                {approvedRequests.length === 0 ? (
                  <p style={{fontSize: '0.85rem', color: '#ef4444'}}>No hay solicitudes registradas aún.</p>
                ) : (
                  <select 
                    value={formData.adoption_request_id} 
                    onChange={e => setFormData({ ...formData, adoption_request_id: e.target.value })}
                    style={{width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem'}}
                    required
                  >
                    {approvedRequests.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.dogs?.name || 'Perro'} — Adoptante: {r.profiles?.full_name || 'Sin nombre'} ({r.status})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label style={{display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px', color: '#475569'}}>Fecha Programada *</label>
                <input 
                  type="date" 
                  value={formData.scheduled_date} 
                  onChange={e => setFormData({ ...formData, scheduled_date: e.target.value })}
                  style={{width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem'}}
                  required
                />
              </div>

              <div>
                <label style={{display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px', color: '#475569'}}>Objetivo / Notas</label>
                <textarea 
                  placeholder="Ej. Llamada para verificar adaptación con otros perros y alimentación..." 
                  value={formData.notes} 
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  style={{width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', minHeight: '80px', fontFamily: 'inherit'}}
                />
              </div>

              <div style={{display: 'flex', gap: '10px', marginTop: '0.5rem'}}>
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  style={{flex: 1, padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white', fontWeight: 600, cursor: 'pointer', color: '#64748b'}}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  style={{flex: 1, padding: '0.75rem', borderRadius: '8px', border: 'none', background: 'var(--primary-orange)', color: 'white', fontWeight: 700, cursor: 'pointer'}}
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
