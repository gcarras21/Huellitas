'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Calendar, Plus, CheckCircle2, Clock, User, X, Edit2, Trash2, Search, RotateCcw } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import { DEFAULT_DOG_IMAGE, formatDateES, handleDogImageError, isPastDate } from '@/lib/formatters';

export default function SeguimientoPostAdopcion() {
  const { toast, confirmAction } = useToast();
  const [followups, setFollowups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFollowup, setEditingFollowup] = useState<any | null>(null);
  const [approvedRequests, setApprovedRequests] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'overdue' | 'completed'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    adoption_request_id: '',
    scheduled_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: ''
  });

  const loadFollowups = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('post_adoption_followups')
      .select(`
        *,
        adoption_requests (
          id,
          dog_id,
          client_id,
          dogs (name, photo_url),
          profiles (full_name, id)
        )
      `)
      .order('scheduled_date', { ascending: true });

    if (error) {
      toast('Error cargando seguimientos: ' + error.message, 'error');
    } else if (data) {
      setFollowups(data);
    }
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
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (data && data.length > 0) {
      setApprovedRequests(data);
      setFormData(prev => ({
        ...prev,
        adoption_request_id: prev.adoption_request_id || data[0].id
      }));
    } else {
      setApprovedRequests([]);
    }
  };

  useEffect(() => {
    loadFollowups();
    loadApprovedRequests();
  }, []);

  const toggleStatus = async (item: any) => {
    const nextStatus = item.status === 'completed' ? 'pending' : 'completed';
    const { error } = await supabase
      .from('post_adoption_followups')
      .update({ status: nextStatus })
      .eq('id', item.id);

    if (error) {
      toast('No se pudo actualizar el seguimiento.', 'error');
      return;
    }

    setFollowups(prev => prev.map(f => f.id === item.id ? { ...f, status: nextStatus } : f));
    toast(nextStatus === 'completed' ? 'Seguimiento marcado como completado.' : 'Seguimiento reabierto como pendiente.', 'success');
  };

  const openCreateModal = () => {
    setEditingFollowup(null);
    setFormData({
      adoption_request_id: approvedRequests[0]?.id || '',
      scheduled_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      notes: ''
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: any) => {
    setEditingFollowup(item);
    setFormData({
      adoption_request_id: item.adoption_request_id || '',
      scheduled_date: item.scheduled_date || '',
      notes: item.notes || ''
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (item: any) => {
    const dogName = item.adoption_requests?.dogs?.name || 'este seguimiento';
    const ok = await confirmAction({
      title: 'Eliminar seguimiento',
      message: `¿Deseas eliminar el seguimiento programado para ${dogName}?`,
      confirmText: 'Eliminar',
      danger: true,
    });
    if (!ok) return;

    const { error } = await supabase.from('post_adoption_followups').delete().eq('id', item.id);
    if (error) {
      toast('Error eliminando seguimiento: ' + error.message, 'error');
    } else {
      setFollowups(prev => prev.filter(f => f.id !== item.id));
      toast('Seguimiento eliminado.', 'success');
    }
  };

  const handleSaveFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.scheduled_date) {
      toast('Selecciona una fecha programada.', 'warning');
      return;
    }

    if (editingFollowup) {
      const { error } = await supabase
        .from('post_adoption_followups')
        .update({
          scheduled_date: formData.scheduled_date,
          notes: formData.notes || 'Seguimiento de control post-adopción.',
        })
        .eq('id', editingFollowup.id);

      if (error) {
        toast('Error al actualizar seguimiento: ' + error.message, 'error');
      } else {
        toast('Seguimiento actualizado correctamente.', 'success');
        setIsModalOpen(false);
        setEditingFollowup(null);
        loadFollowups();
      }
      return;
    }

    if (!formData.adoption_request_id) {
      toast('Selecciona una adopción aprobada.', 'warning');
      return;
    }

    const { error } = await supabase.from('post_adoption_followups').insert([{
      adoption_request_id: formData.adoption_request_id,
      scheduled_date: formData.scheduled_date,
      status: 'pending',
      notes: formData.notes || 'Seguimiento de control post-adopción.'
    }]);

    if (error) {
      toast('Error al programar seguimiento: ' + error.message, 'error');
    } else {
      toast('Seguimiento agendado con éxito.', 'success');
      setIsModalOpen(false);
      loadFollowups();
    }
  };

  const filteredFollowups = followups.filter(f => {
    const overdue = f.status !== 'completed' && isPastDate(f.scheduled_date);
    if (filterStatus === 'pending' && f.status === 'completed') return false;
    if (filterStatus === 'completed' && f.status !== 'completed') return false;
    if (filterStatus === 'overdue' && !overdue) return false;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const dogName = (f.adoption_requests?.dogs?.name || '').toLowerCase();
      const adopterName = (f.adoption_requests?.profiles?.full_name || '').toLowerCase();
      const notes = (f.notes || '').toLowerCase();
      return dogName.includes(q) || adopterName.includes(q) || notes.includes(q);
    }
    return true;
  });

  return (
    <div style={{ maxWidth: '1200px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Seguimiento Post-Adopción</h1>
          <p className="page-subtitle">Bitácora de llamadas y visitas a los perritos en sus nuevos hogares.</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          style={{ backgroundColor: 'var(--primary-orange)', color: 'white', border: 'none', padding: '0.75rem 1.25rem', borderRadius: '10px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem', fontFamily: 'inherit' }}
        >
          <Plus size={18} /> Agendar Visita
        </button>
      </div>

      {/* Filters & Search */}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.55rem 0.9rem', flex: '1 1 240px', maxWidth: '380px' }}>
          <Search size={16} color="#94a3b8" />
          <input
            type="text"
            placeholder="Buscar por perrito, adoptante o notas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.9rem', fontFamily: 'inherit' }}
          />
        </div>
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'Todos' },
            { id: 'pending', label: 'Pendientes' },
            { id: 'overdue', label: 'Vencidos' },
            { id: 'completed', label: 'Completados' },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterStatus(tab.id as any)}
              style={{
                padding: '0.5rem 0.9rem',
                borderRadius: '999px',
                border: filterStatus === tab.id ? '1px solid var(--primary-orange)' : '1px solid #e2e8f0',
                background: filterStatus === tab.id ? 'var(--primary-orange-light)' : '#fff',
                color: filterStatus === tab.id ? 'var(--primary-orange)' : '#475569',
                fontWeight: 600,
                fontSize: '0.82rem',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {[1, 2, 3].map(i => <div key={i} className="skeleton-box" style={{ height: '105px' }} />)}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {filteredFollowups.map(f => {
            const dogName = f.adoption_requests?.dogs?.name || 'Adopción sin vínculo de perro';
            const adopterName = f.adoption_requests?.profiles?.full_name || 'Adoptante no especificado';
            const overdue = f.status !== 'completed' && isPastDate(f.scheduled_date);

            return (
              <div
                key={f.id}
                style={{
                  backgroundColor: 'white',
                  border: overdue ? '1px solid #fecaca' : '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
                }}
              >
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flex: '1 1 260px', minWidth: 0 }}>
                  <img
                    src={f.adoption_requests?.dogs?.photo_url || DEFAULT_DOG_IMAGE}
                    alt={dogName}
                    onError={handleDogImageError}
                    style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center 20%', flexShrink: 0, backgroundColor: '#f1f5f9' }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: '#1e293b' }}>{dogName}</h3>
                      {overdue && (
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, background: '#fff1f0', color: '#cf1322', padding: '2px 8px', borderRadius: '999px' }}>
                          VENCIDO
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: '#64748b', display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '4px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><User size={14} /> {adopterName}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: f.status === 'completed' ? '#10b981' : overdue ? '#cf1322' : '#d97706', fontWeight: 600 }}>
                        <Calendar size={14} /> {formatDateES(f.scheduled_date)}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.88rem', color: '#475569', marginTop: '6px', lineHeight: 1.4 }}>
                      {f.notes || 'Llamada de seguimiento rutinaria.'}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {f.status === 'completed' ? (
                    <button
                      type="button"
                      onClick={() => toggleStatus(f)}
                      title="Reabrir seguimiento"
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#10b981', fontWeight: 600, padding: '7px 14px', backgroundColor: '#dcfce7', border: 'none', borderRadius: '30px', fontSize: '0.84rem', cursor: 'pointer', fontFamily: 'inherit' }}
                    >
                      <CheckCircle2 size={16} /> Completado <RotateCcw size={13} style={{ opacity: 0.7 }} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleStatus(f)}
                      style={{ backgroundColor: 'white', border: '1px solid #cbd5e1', padding: '7px 14px', borderRadius: '30px', fontWeight: 600, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', fontFamily: 'inherit' }}
                    >
                      <Clock size={16} /> Marcar Completado
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openEditModal(f)}
                    title="Editar seguimiento"
                    style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', cursor: 'pointer' }}
                  >
                    <Edit2 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(f)}
                    title="Eliminar seguimiento"
                    style={{ background: '#fff1f0', border: '1px solid #fecaca', borderRadius: '10px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#e53e3e', cursor: 'pointer' }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}

          {filteredFollowups.length === 0 && (
            <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: '#64748b', backgroundColor: 'white', borderRadius: '14px', border: '1px dashed #cbd5e1' }}>
              No hay seguimientos que coincidan con los filtros actuales.<br />
              Al aprobar adopciones en Solicitudes, se programarán automáticamente aquí.
            </div>
          )}
        </div>
      )}

      {/* Modal Agendar / Editar Visita */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setIsModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'white',
              borderRadius: '18px',
              padding: '1.75rem',
              maxWidth: '500px',
              width: '100%',
              maxHeight: '90dvh',
              overflowY: 'auto',
              boxShadow: '0 20px 40px rgba(0,0,0,0.18)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0, color: '#1e293b' }}>
                {editingFollowup ? 'Editar Seguimiento' : 'Agendar Seguimiento'}
              </h2>
              <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveFollowup} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {!editingFollowup && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px', color: '#475569' }}>
                    Adopción Aprobada *
                  </label>
                  {approvedRequests.length === 0 ? (
                    <p style={{ fontSize: '0.85rem', color: '#b45309', background: '#fffbeb', padding: '0.75rem', borderRadius: '8px', border: '1px solid #fde68a' }}>
                      Aún no hay solicitudes con estado <strong>Aprobada</strong>. Aprueba una solicitud primero en el tablero de Solicitudes.
                    </p>
                  ) : (
                    <select
                      value={formData.adoption_request_id}
                      onChange={e => setFormData({ ...formData, adoption_request_id: e.target.value })}
                      style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', fontFamily: 'inherit' }}
                      required
                    >
                      {approvedRequests.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.dogs?.name || 'Perro'} — Adoptante: {r.profiles?.full_name || 'Sin nombre'}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px', color: '#475569' }}>
                  Fecha Programada *
                </label>
                <input
                  type="date"
                  value={formData.scheduled_date}
                  onChange={e => setFormData({ ...formData, scheduled_date: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', fontFamily: 'inherit' }}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px', color: '#475569' }}>
                  Objetivo / Notas
                </label>
                <textarea
                  placeholder="Ej. Llamada para verificar adaptación con otros perros y alimentación..."
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', minHeight: '90px', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white', fontWeight: 600, cursor: 'pointer', color: '#64748b', fontFamily: 'inherit' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!editingFollowup && approvedRequests.length === 0}
                  style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', border: 'none', background: 'var(--primary-orange)', color: 'white', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', opacity: !editingFollowup && approvedRequests.length === 0 ? 0.5 : 1 }}
                >
                  {editingFollowup ? 'Actualizar' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
