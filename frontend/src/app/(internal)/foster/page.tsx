'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Home, Phone, MapPin, Users, Plus, X, Edit2, Trash2, Power } from 'lucide-react';
import styles from './foster.module.css';
import { useToast } from '@/components/ToastProvider';

export default function FosterPage() {
  const { toast, confirmAction } = useToast();
  const [fosters, setFosters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFoster, setEditingFoster] = useState<any | null>(null);
  const [formData, setFormData] = useState({ name: '', phone: '', address: '', capacity: 1, notes: '' });

  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedFoster, setSelectedFoster] = useState<any | null>(null);
  const [availableDogs, setAvailableDogs] = useState<any[]>([]);
  const [selectedDogId, setSelectedDogId] = useState<string>('');

  const fetchFosters = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('foster_homes').select('*, dogs(id, name, is_adopted)');
    if (error) {
      toast('Error cargando hogares temporales: ' + error.message, 'error');
    } else if (data) {
      setFosters(data);
    }
    setLoading(false);
  };

  useEffect(() => { fetchFosters(); }, []);

  const openCreateModal = () => {
    setEditingFoster(null);
    setFormData({ name: '', phone: '', address: '', capacity: 1, notes: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (foster: any) => {
    setEditingFoster(foster);
    setFormData({
      name: foster.name || '',
      phone: foster.phone || '',
      address: foster.address || '',
      capacity: foster.capacity || 1,
      notes: foster.notes || '',
    });
    setIsModalOpen(true);
  };

  const openAssignModal = async (foster: any) => {
    const activeGuests = (foster.dogs || []).filter((d: any) => !d.is_adopted);
    if (activeGuests.length >= (foster.capacity || 1)) {
      toast(`"${foster.name}" ya alcanzó su capacidad máxima (${foster.capacity}).`, 'warning');
      return;
    }
    setSelectedFoster(foster);
    const { data } = await supabase
      .from('dogs')
      .select('id, name')
      .is('foster_home_id', null)
      .eq('is_adopted', false)
      .order('name');
    setAvailableDogs(data || []);
    setSelectedDogId(data && data.length > 0 ? data[0].id : '');
    setIsAssignModalOpen(true);
  };

  const handleAssignDog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDogId || !selectedFoster) return;
    const { error } = await supabase.from('dogs').update({ foster_home_id: selectedFoster.id }).eq('id', selectedDogId);
    if (error) {
      toast('Error asignando perro: ' + error.message, 'error');
      return;
    }
    toast('Perro asignado al hogar temporal.', 'success');
    setIsAssignModalOpen(false);
    fetchFosters();
  };

  const handleRemoveDog = async (dogId: string) => {
    const ok = await confirmAction({
      title: 'Retirar huésped',
      message: '¿Seguro que quieres quitar a este perro de la casa puente?',
      confirmText: 'Quitar',
      danger: true,
    });
    if (!ok) return;

    const { error } = await supabase.from('dogs').update({ foster_home_id: null }).eq('id', dogId);
    if (error) {
      toast('Error quitando perro: ' + error.message, 'error');
    } else {
      toast('Perro retirado de la casa puente.', 'success');
      fetchFosters();
    }
  };

  const toggleFosterStatus = async (foster: any) => {
    const nextStatus = foster.status === 'active' ? 'inactive' : 'active';
    const { error } = await supabase.from('foster_homes').update({ status: nextStatus }).eq('id', foster.id);
    if (error) {
      toast('No se pudo cambiar el estado.', 'error');
    } else {
      toast(`Casa puente marcada como ${nextStatus === 'active' ? 'Activa' : 'Inactiva'}.`, 'success');
      fetchFosters();
    }
  };

  const handleDeleteFoster = async (foster: any) => {
    const ok = await confirmAction({
      title: 'Eliminar hogar temporal',
      message: `¿Deseas eliminar "${foster.name}"? Los perros hospedados quedarán sin casa puente asignada.`,
      confirmText: 'Eliminar',
      danger: true,
    });
    if (!ok) return;

    await supabase.from('dogs').update({ foster_home_id: null }).eq('foster_home_id', foster.id);
    const { error } = await supabase.from('foster_homes').delete().eq('id', foster.id);
    if (error) {
      toast('Error eliminando casa puente: ' + error.message, 'error');
    } else {
      toast('Hogar temporal eliminado.', 'success');
      fetchFosters();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...formData, capacity: Math.max(1, Number(formData.capacity) || 1) };
    if (editingFoster) {
      const { error } = await supabase.from('foster_homes').update(payload).eq('id', editingFoster.id);
      if (error) {
        toast('Error actualizando casa puente: ' + error.message, 'error');
        return;
      }
      toast('Hogar temporal actualizado.', 'success');
    } else {
      const { error } = await supabase.from('foster_homes').insert([{ ...payload, status: 'active' }]);
      if (error) {
        toast('Error registrando casa puente: ' + error.message, 'error');
        return;
      }
      toast('Hogar temporal registrado.', 'success');
    }

    setIsModalOpen(false);
    setEditingFoster(null);
    setFormData({ name: '', phone: '', address: '', capacity: 1, notes: '' });
    fetchFosters();
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className="page-title">Hogares Temporales</h1>
          <p className="page-subtitle">Gestiona la red de voluntarios que hospedan perros temporalmente.</p>
        </div>
        <button type="button" className={styles.btnAdd} onClick={openCreateModal}>
          <Plus size={18} /> Nueva Casa Puente
        </button>
      </div>

      {loading ? (
        <div className={styles.grid}>
          {[1, 2].map(i => <div key={i} className="skeleton-box" style={{ height: '220px' }} />)}
        </div>
      ) : (
        <div className={styles.grid}>
          {fosters.map(foster => {
            const activeDogs = (foster.dogs || []).filter((d: any) => !d.is_adopted);
            return (
              <div key={foster.id} className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.name}>{foster.name}</div>
                  <div className={`${styles.status} ${styles[foster.status] || ''}`}>
                    {foster.status === 'active' ? 'Activa' : 'Inactiva'}
                  </div>
                </div>

                <div className={styles.infoLine}><Phone size={16} /> {foster.phone || 'Sin teléfono'}</div>
                <div className={styles.infoLine}><MapPin size={16} /> {foster.address || 'Sin dirección'}</div>
                <div className={styles.infoLine}>
                  <Users size={16} /> Ocupación: {activeDogs.length} / {foster.capacity} perro(s)
                </div>

                {foster.notes && (
                  <div style={{ fontSize: '0.85rem', color: '#64748b', fontStyle: 'italic' }}>"{foster.notes}"</div>
                )}

                <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                  <button type="button" onClick={() => toggleFosterStatus(foster)} title={foster.status === 'active' ? 'Marcar Inactiva' : 'Marcar Activa'} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '5px 8px', color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', fontWeight: 600, fontFamily: 'inherit' }}>
                    <Power size={13} /> {foster.status === 'active' ? 'Pausar' : 'Activar'}
                  </button>
                  <button type="button" onClick={() => openEditModal(foster)} title="Editar" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '5px 7px', color: '#475569', cursor: 'pointer' }}>
                    <Edit2 size={14} />
                  </button>
                  <button type="button" onClick={() => handleDeleteFoster(foster)} title="Eliminar" style={{ background: '#fff1f0', border: '1px solid #fecaca', borderRadius: '6px', padding: '5px 7px', color: '#e53e3e', cursor: 'pointer' }}>
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className={styles.dogsList}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Huéspedes actuales:</div>
                    {foster.status === 'active' && (
                      <button type="button" onClick={() => openAssignModal(foster)} style={{ background: 'none', border: 'none', color: 'var(--primary-orange)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '2px', fontFamily: 'inherit' }}>
                        <Plus size={14} /> Asignar
                      </button>
                    )}
                  </div>
                  {activeDogs.length > 0 ? (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {activeDogs.map((dog: any) => (
                        <span key={dog.id} style={{ background: 'var(--primary-orange-light)', color: 'var(--primary-orange)', padding: '4px 10px', borderRadius: '12px', fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          🐶 {dog.name}
                          <button type="button" onClick={() => handleRemoveDog(dog.id)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'flex' }} title="Quitar de esta casa"><X size={12} /></button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Ninguno en este momento.</div>
                  )}
                </div>
              </div>
            );
          })}

          {fosters.length === 0 && (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <Home size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
              <p>No tienes Casas Puente registradas. ¡Agrega a tu primer voluntario!</p>
            </div>
          )}
        </div>
      )}

      {isModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsModalOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()} style={{ maxHeight: '90dvh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h2 style={{ fontWeight: 700 }}>{editingFoster ? 'Editar Casa Puente' : 'Registrar Casa Puente'}</h2>
              <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}><X /></button>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <input placeholder="Nombre del Voluntario (ej. Familia Pérez)" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontFamily: 'inherit' }} />
              <input placeholder="Teléfono" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontFamily: 'inherit' }} />
              <input placeholder="Dirección completa" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontFamily: 'inherit' }} />
              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>¿Cuántos perros pueden hospedar a la vez?</label>
                <input type="number" min="1" value={formData.capacity} onChange={e => setFormData({ ...formData, capacity: Math.max(1, parseInt(e.target.value, 10) || 1) })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', width: '100%', marginTop: '4px', fontFamily: 'inherit' }} />
              </div>
              <textarea placeholder="Notas extras (ej. Tienen 2 gatos, jardín grande, no apto para cachorros)" value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', minHeight: '80px', fontFamily: 'inherit' }} />

              <button type="submit" style={{ background: 'var(--primary-orange)', color: 'white', border: 'none', padding: '0.9rem', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                {editingFoster ? 'Guardar Cambios' : 'Guardar Casa'}
              </button>
            </form>
          </div>
        </div>
      )}

      {isAssignModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsAssignModalOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()} style={{ maxHeight: '90dvh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h2 style={{ fontWeight: 700 }}>Asignar Perro al Voluntario</h2>
              <button type="button" onClick={() => setIsAssignModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}><X /></button>
            </div>
            {availableDogs.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No hay perros disponibles sin casa puente en este momento.</p>
            ) : (
              <form onSubmit={handleAssignDog} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Selecciona un perro disponible:</label>
                <select value={selectedDogId} onChange={(e) => setSelectedDogId(e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'inherit' }}>
                  {availableDogs.map(dog => (
                    <option key={dog.id} value={dog.id}>{dog.name}</option>
                  ))}
                </select>
                <button type="submit" style={{ background: 'var(--primary-orange)', color: 'white', border: 'none', padding: '0.9rem', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  Asignar Perro
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
