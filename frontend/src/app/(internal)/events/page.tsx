'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Calendar as CalendarIcon, MapPin, Plus, X, Dog, Edit2, Trash2, RotateCcw } from 'lucide-react';
import styles from './events.module.css';
import { useToast } from '@/components/ToastProvider';
import { formatDateES, isPastDate } from '@/lib/formatters';

export default function EventsPage() {
  const { toast, confirmAction } = useToast();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  const [formData, setFormData] = useState({ title: '', description: '', event_date: '', location: '' });

  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [availableDogs, setAvailableDogs] = useState<any[]>([]);
  const [selectedDogId, setSelectedDogId] = useState<string>('');

  const fetchEvents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('events')
      .select(`
        *,
        event_dogs (
          dog_id,
          dogs ( id, name )
        )
      `)
      .order('event_date', { ascending: true });

    if (error) {
      toast('Error cargando eventos: ' + error.message, 'error');
    } else if (data) {
      setEvents(data);
    }
    setLoading(false);
  };

  useEffect(() => { fetchEvents(); }, []);

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormData({ title: '', description: '', event_date: '', location: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (ev: any) => {
    setEditingEvent(ev);
    setFormData({
      title: ev.title || '',
      description: ev.description || '',
      event_date: ev.event_date || '',
      location: ev.location || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingEvent) {
      const { error } = await supabase.from('events').update(formData).eq('id', editingEvent.id);
      if (error) {
        toast('Error actualizando evento: ' + error.message, 'error');
        return;
      }
      toast('Evento actualizado.', 'success');
    } else {
      const { error } = await supabase.from('events').insert([{ ...formData, status: 'upcoming' }]);
      if (error) {
        toast('Error creando evento: ' + error.message, 'error');
        return;
      }
      toast('Evento programado con éxito.', 'success');
    }

    setIsModalOpen(false);
    setEditingEvent(null);
    setFormData({ title: '', description: '', event_date: '', location: '' });
    fetchEvents();
  };

  const handleDeleteEvent = async (ev: any) => {
    const ok = await confirmAction({
      title: 'Eliminar evento',
      message: `¿Seguro que deseas eliminar "${ev.title}"? También se quitarán las asignaciones de perros.`,
      confirmText: 'Eliminar',
      danger: true,
    });
    if (!ok) return;

    await supabase.from('event_dogs').delete().eq('event_id', ev.id);
    const { error } = await supabase.from('events').delete().eq('id', ev.id);
    if (error) {
      toast('Error eliminando evento: ' + error.message, 'error');
    } else {
      toast('Evento eliminado.', 'success');
      fetchEvents();
    }
  };

  const openAssignModal = async (eventId: string) => {
    setSelectedEventId(eventId);
    const { data } = await supabase.from('dogs').select('id, name').eq('is_adopted', false).order('name');
    setAvailableDogs(data || []);
    setSelectedDogId(data && data.length > 0 ? data[0].id : '');
    setIsAssignModalOpen(true);
  };

  const handleAssignDog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDogId || !selectedEventId) return;

    const { data: existing } = await supabase.from('event_dogs').select('id').eq('event_id', selectedEventId).eq('dog_id', selectedDogId);
    if (existing && existing.length > 0) {
      toast('Ese perro ya está asignado a este evento.', 'warning');
      return;
    }

    const { error } = await supabase.from('event_dogs').insert([{ event_id: selectedEventId, dog_id: selectedDogId }]);
    if (error) {
      toast('Error asignando perro: ' + error.message, 'error');
      return;
    }
    toast('Perrito añadido al evento.', 'success');
    setIsAssignModalOpen(false);
    fetchEvents();
  };

  const handleRemoveDog = async (eventId: string, dogId: string) => {
    const ok = await confirmAction({
      title: 'Quitar asistente',
      message: '¿Seguro que quieres quitar a este perro del evento?',
      confirmText: 'Quitar',
      danger: true,
    });
    if (!ok) return;

    const { error } = await supabase.from('event_dogs').delete().eq('event_id', eventId).eq('dog_id', dogId);
    if (error) {
      toast('Error quitando perro: ' + error.message, 'error');
    } else {
      toast('Perro retirado del evento.', 'success');
      fetchEvents();
    }
  };

  const updateStatus = async (eventId: string, newStatus: string) => {
    const { error } = await supabase.from('events').update({ status: newStatus }).eq('id', eventId);
    if (error) {
      toast('Error actualizando estado: ' + error.message, 'error');
    } else {
      toast('Estado del evento actualizado.', 'success');
      fetchEvents();
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className="page-title">Eventos y Ferias</h1>
          <p className="page-subtitle">Organiza ferias de adopción (los eventos activos se muestran también al público).</p>
        </div>
        <button type="button" className={styles.btnAdd} onClick={openCreateModal}>
          <CalendarIcon size={18} /> Crear Evento
        </button>
      </div>

      {loading ? (
        <div className={styles.grid}>
          {[1, 2].map(i => <div key={i} className="skeleton-box" style={{ height: '230px' }} />)}
        </div>
      ) : (
        <div className={styles.grid}>
          {events.length === 0 ? (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)' }}>
              <CalendarIcon size={56} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
              <p style={{ fontSize: '1.15rem', fontWeight: 600 }}>No tienes eventos programados.</p>
              <p>Empieza organizando tu primera feria de adopción.</p>
            </div>
          ) : (
            events.map(event => {
              const pastUpcoming = event.status === 'upcoming' && isPastDate(event.event_date);
              return (
                <div key={event.id} className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div className={styles.title}>{event.title}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div
                        className={`${styles.status} ${styles[event.status] || ''}`}
                        style={pastUpcoming ? { background: '#fff7e6', color: '#d46b08' } : undefined}
                      >
                        {pastUpcoming
                          ? 'Fecha pasada'
                          : event.status === 'upcoming'
                          ? 'Próximo'
                          : event.status === 'completed'
                          ? 'Completado'
                          : 'Cancelado'}
                      </div>
                    </div>
                  </div>

                  <div className={styles.infoLine}><CalendarIcon size={16} /> {formatDateES(event.event_date)}</div>
                  <div className={styles.infoLine}><MapPin size={16} /> {event.location}</div>
                  {event.description && <div style={{ fontSize: '0.85rem', color: '#64748b', fontStyle: 'italic' }}>"{event.description}"</div>}

                  <div style={{ marginTop: '0.5rem', display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                    {event.status === 'upcoming' ? (
                      <>
                        <button type="button" onClick={() => updateStatus(event.id, 'completed')} style={{ background: '#f6ffed', color: '#389e0d', border: '1px solid #b7eb8f', borderRadius: '6px', padding: '4px 9px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                          Marcar Completado
                        </button>
                        <button type="button" onClick={() => updateStatus(event.id, 'cancelled')} style={{ background: '#fff1f0', color: '#cf1322', border: '1px solid #ffa39e', borderRadius: '6px', padding: '4px 9px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => updateStatus(event.id, 'upcoming')} style={{ background: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd', borderRadius: '6px', padding: '4px 9px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontFamily: 'inherit' }}>
                        <RotateCcw size={12} /> Reactivar
                      </button>
                    )}

                    <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
                      <button type="button" onClick={() => openEditModal(event)} title="Editar evento" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '5px 7px', color: '#475569', cursor: 'pointer' }}>
                        <Edit2 size={14} />
                      </button>
                      <button type="button" onClick={() => handleDeleteEvent(event)} title="Eliminar evento" style={{ background: '#fff1f0', border: '1px solid #fecaca', borderRadius: '6px', padding: '5px 7px', color: '#e53e3e', cursor: 'pointer' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className={styles.dogsList}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Dog size={14} /> Asistentes ({event.event_dogs?.length || 0})
                      </div>
                      {event.status === 'upcoming' && (
                        <button type="button" onClick={() => openAssignModal(event.id)} style={{ background: 'none', border: 'none', color: 'var(--primary-orange)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '2px', fontFamily: 'inherit' }}>
                          <Plus size={14} /> Asignar Perro
                        </button>
                      )}
                    </div>

                    {event.event_dogs && event.event_dogs.length > 0 ? (
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {event.event_dogs.map((ed: any) => (
                          <span key={ed.dog_id} className={styles.dogBadge}>
                            {ed.dogs?.name}
                            {event.status === 'upcoming' && (
                              <button type="button" onClick={() => handleRemoveDog(event.id, ed.dog_id)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'flex' }} title="Quitar del evento">
                                <X size={12} />
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Aún no has seleccionado qué perros irán.</div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal Crear / Editar Evento */}
      {isModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsModalOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()} style={{ maxHeight: '90dvh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h2 style={{ fontWeight: 700 }}>{editingEvent ? 'Editar Evento' : 'Programar Evento'}</h2>
              <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}><X /></button>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <input placeholder="Nombre del Evento (ej. Feria de Adopción Parque México)" required value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontWeight: 600, fontFamily: 'inherit' }} />
              <input type="date" required value={formData.event_date} onChange={e => setFormData({ ...formData, event_date: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontFamily: 'inherit' }} />
              <input placeholder="Ubicación" required value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontFamily: 'inherit' }} />
              <textarea placeholder="Descripción (ej. Horario, requisitos, actividades...)" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', minHeight: '85px', fontFamily: 'inherit' }} />

              <button type="submit" style={{ background: 'var(--primary-orange)', color: 'white', border: 'none', padding: '0.9rem', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', marginTop: '0.25rem', fontFamily: 'inherit' }}>
                {editingEvent ? 'Guardar Cambios' : 'Guardar Evento'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Asignar Perro */}
      {isAssignModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsAssignModalOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()} style={{ maxHeight: '90dvh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h2 style={{ fontWeight: 700 }}>¿Quién asistirá al evento?</h2>
              <button type="button" onClick={() => setIsAssignModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}><X /></button>
            </div>
            {availableDogs.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No hay perros disponibles para adopción en este momento.</p>
            ) : (
              <form onSubmit={handleAssignDog} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Selecciona un perro disponible:</label>
                <select value={selectedDogId} onChange={(e) => setSelectedDogId(e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', width: '100%', fontWeight: 600, fontFamily: 'inherit' }}>
                  {availableDogs.map(dog => (
                    <option key={dog.id} value={dog.id}>{dog.name}</option>
                  ))}
                </select>
                <button type="submit" style={{ background: 'var(--primary-orange)', color: 'white', border: 'none', padding: '0.9rem', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  Añadir al Evento
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
