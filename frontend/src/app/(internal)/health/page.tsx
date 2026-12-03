'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { HeartPulse, Syringe, Pill, Stethoscope, Plus, X, Calendar, User, Trash2, Edit2, Search } from 'lucide-react';
import styles from './health.module.css';
import { useToast } from '@/components/ToastProvider';
import { DEFAULT_DOG_IMAGE, formatDateES, handleDogImageError, isPastDate } from '@/lib/formatters';

export default function HealthPage() {
  const { toast, confirmAction } = useToast();
  const [dogs, setDogs] = useState<any[]>([]);
  const [loadingDogs, setLoadingDogs] = useState(true);
  const [dogSearch, setDogSearch] = useState('');
  const [selectedDog, setSelectedDog] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any | null>(null);

  const [formData, setFormData] = useState({
    record_type: 'vaccine',
    description: '',
    date_administered: '',
    next_due_date: '',
    vet_name: ''
  });

  const fetchDogs = async () => {
    setLoadingDogs(true);
    const { data, error } = await supabase.from('dogs').select('*').order('name');
    if (error) {
      toast('Error cargando pacientes: ' + error.message, 'error');
    } else if (data) {
      setDogs(data);
      if (data.length > 0 && !selectedDog) {
        selectDog(data[0]);
      }
    }
    setLoadingDogs(false);
  };

  const selectDog = async (dog: any) => {
    setSelectedDog(dog);
    setLoadingRecords(true);
    const { data, error } = await supabase
      .from('medical_records')
      .select('*')
      .eq('dog_id', dog.id)
      .order('date_administered', { ascending: false });
    if (error) {
      toast('Error cargando expediente: ' + error.message, 'error');
    }
    setRecords(data || []);
    setLoadingRecords(false);
  };

  useEffect(() => {
    fetchDogs();
  }, []);

  const openCreateModal = () => {
    setEditingRecord(null);
    setFormData({ record_type: 'vaccine', description: '', date_administered: '', next_due_date: '', vet_name: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (record: any) => {
    setEditingRecord(record);
    setFormData({
      record_type: record.record_type || 'vaccine',
      description: record.description || '',
      date_administered: record.date_administered || '',
      next_due_date: record.next_due_date || '',
      vet_name: record.vet_name || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDog) return;

    const payload = {
      ...formData,
      date_administered: formData.date_administered || null,
      next_due_date: formData.next_due_date || null,
      vet_name: formData.vet_name.trim() || null,
    };

    if (editingRecord) {
      const { error } = await supabase.from('medical_records').update(payload).eq('id', editingRecord.id);
      if (error) {
        toast('Error actualizando registro: ' + error.message, 'error');
        return;
      }
      toast('Registro médico actualizado.', 'success');
    } else {
      const { error } = await supabase.from('medical_records').insert([{ ...payload, dog_id: selectedDog.id }]);
      if (error) {
        toast('Error guardando registro: ' + error.message, 'error');
        return;
      }
      toast('Registro médico guardado.', 'success');
    }

    setIsModalOpen(false);
    setEditingRecord(null);
    setFormData({ record_type: 'vaccine', description: '', date_administered: '', next_due_date: '', vet_name: '' });
    selectDog(selectedDog);
  };

  const handleDelete = async (recordId: string) => {
    const ok = await confirmAction({
      title: 'Eliminar registro médico',
      message: '¿Estás seguro de que deseas eliminar este registro del expediente?',
      confirmText: 'Eliminar',
      danger: true,
    });
    if (!ok) return;

    const { error } = await supabase.from('medical_records').delete().eq('id', recordId);
    if (error) {
      toast('Error eliminando registro: ' + error.message, 'error');
    } else {
      toast('Registro médico eliminado.', 'success');
      if (selectedDog) selectDog(selectedDog);
    }
  };

  const getIcon = (type: string) => {
    if (type === 'vaccine') return <Syringe size={20} />;
    if (type === 'surgery') return <HeartPulse size={20} />;
    if (type === 'deworming') return <Pill size={20} />;
    return <Stethoscope size={20} />;
  };

  const filteredDogs = dogs.filter(d =>
    (d.name || '').toLowerCase().includes(dogSearch.toLowerCase()) ||
    (d.breed || '').toLowerCase().includes(dogSearch.toLowerCase())
  );

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className="page-title">Expediente Médico</h1>
          <p className="page-subtitle">Lleva el control de vacunas, desparasitaciones y cirugías de cada perro.</p>
        </div>
      </div>

      <div className={styles.layout}>
        {/* SIDEBAR: Lista de Perros */}
        <div className={styles.sidebar}>
          <div style={{ padding: '0.85rem', borderBottom: '1px solid var(--border-color)', background: '#f8fafc', position: 'sticky', top: 0, zIndex: 10 }}>
            <div style={{ fontWeight: 700, marginBottom: '0.5rem', fontSize: '0.9rem' }}>Directorio de Pacientes</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.4rem 0.65rem' }}>
              <Search size={14} color="#94a3b8" />
              <input
                type="text"
                placeholder="Buscar paciente..."
                value={dogSearch}
                onChange={e => setDogSearch(e.target.value)}
                style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.83rem', fontFamily: 'inherit' }}
              />
            </div>
          </div>

          {loadingDogs ? (
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {[1, 2, 3].map(i => <div key={i} className="skeleton-box" style={{ height: '54px' }} />)}
            </div>
          ) : (
            filteredDogs.map(dog => (
              <div
                key={dog.id}
                className={`${styles.dogItem} ${selectedDog?.id === dog.id ? styles.active : ''}`}
                onClick={() => selectDog(dog)}
              >
                <img
                  src={dog.photo_url || DEFAULT_DOG_IMAGE}
                  alt={dog.name}
                  onError={handleDogImageError}
                  className={styles.dogAvatar}
                  style={{ objectPosition: 'center 20%' }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{dog.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{dog.size || 'Tamaño sin especificar'}</div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* DETALLE: Expediente del Perro */}
        <div className={styles.content}>
          {selectedDog ? (
            <>
              <div className={styles.contentHeader} style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '4px' }}>Historial de {selectedDog.name}</h2>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>ID: {selectedDog.id.split('-')[0]} · {selectedDog.breed || 'Mestizo'}</div>
                </div>
                <button type="button" className={styles.btnAdd} onClick={openCreateModal}>
                  <Plus size={18} /> Añadir Registro
                </button>
              </div>

              <div className={styles.timeline}>
                {loadingRecords ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {[1, 2].map(i => <div key={i} className="skeleton-box" style={{ height: '84px' }} />)}
                  </div>
                ) : records.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3.5rem 1.5rem', color: 'var(--text-muted)' }}>
                    <Stethoscope size={56} style={{ margin: '0 auto 1.25rem', opacity: 0.3 }} />
                    <p style={{ fontSize: '1.05rem', fontWeight: 600 }}>No hay registros médicos para {selectedDog.name}.</p>
                    <p style={{ fontSize: '0.85rem', marginTop: '0.4rem' }}>Añade su primera vacuna, cirugía o desparasitación.</p>
                  </div>
                ) : (
                  records.map(record => {
                    const overdue = record.next_due_date && isPastDate(record.next_due_date);
                    return (
                      <div key={record.id} className={styles.recordItem} style={{ flexWrap: 'wrap' }}>
                        <div className={`${styles.recordIcon} ${styles[record.record_type] || ''}`} style={record.record_type === 'checkup' ? { background: '#eff6ff', color: '#2563eb' } : undefined}>
                          {getIcon(record.record_type)}
                        </div>
                        <div className={styles.recordDetails} style={{ flex: '1 1 200px', minWidth: 0 }}>
                          <div className={styles.recordTitle}>{record.description}</div>
                          <div className={styles.recordDate} style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <Calendar size={14} /> Aplicado: {record.date_administered ? formatDateES(record.date_administered) : 'Sin fecha'}
                            </span>
                            {record.next_due_date && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: overdue ? '#cf1322' : 'var(--primary-orange)', fontWeight: 600 }}>
                                <Calendar size={14} /> Próxima dosis: {formatDateES(record.next_due_date)} {overdue ? '(Vencida)' : ''}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <User size={14} /> Veterinario: {record.vet_name || 'No registrado'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '4px', alignSelf: 'flex-start' }}>
                          <button
                            type="button"
                            onClick={() => openEditModal(record)}
                            style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer', color: '#475569', padding: '7px' }}
                            title="Editar registro"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(record.id)}
                            style={{ background: '#fff1f0', border: '1px solid #fecaca', borderRadius: '8px', cursor: 'pointer', color: '#ef4444', padding: '7px' }}
                            title="Eliminar registro"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', padding: '2rem', textAlign: 'center' }}>
              Selecciona un paciente en el directorio para ver su expediente.
            </div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsModalOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()} style={{ maxHeight: '90dvh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h2 style={{ fontWeight: 700 }}>{editingRecord ? 'Editar Registro Médico' : 'Añadir Registro Médico'}</h2>
              <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}><X /></button>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Tipo de Registro</label>
                <select required value={formData.record_type} onChange={e => setFormData({ ...formData, record_type: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'inherit' }}>
                  <option value="vaccine">Vacuna</option>
                  <option value="deworming">Desparasitación</option>
                  <option value="surgery">Cirugía (ej. Esterilización)</option>
                  <option value="checkup">Revisión General</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Descripción / Tratamiento</label>
                <input required placeholder="Ej. Vacuna Múltiple, Bravecto, Esterilización..." value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'inherit' }} />
              </div>

              <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 160px' }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Fecha de Aplicación</label>
                  <input type="date" value={formData.date_administered} onChange={e => setFormData({ ...formData, date_administered: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'inherit' }} />
                </div>
                <div style={{ flex: '1 1 160px' }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Próxima Dosis (opcional)</label>
                  <input type="date" value={formData.next_due_date} onChange={e => setFormData({ ...formData, next_due_date: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'inherit' }} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Nombre del Veterinario (opcional)</label>
                <input placeholder="Ej. Dr. Martínez - Clínica Vet" value={formData.vet_name} onChange={e => setFormData({ ...formData, vet_name: e.target.value })} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'inherit' }} />
              </div>

              <button type="submit" style={{ background: 'var(--primary-orange)', color: 'white', border: 'none', padding: '0.9rem', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', marginTop: '0.25rem', fontFamily: 'inherit' }}>
                {editingRecord ? 'Guardar Cambios' : 'Guardar Expediente'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
