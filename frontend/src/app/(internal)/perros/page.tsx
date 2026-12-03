'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Plus, X, Dog, Edit2, Search, Trash2 } from 'lucide-react';
import styles from './perros.module.css';
import { useToast } from '@/components/ToastProvider';
import { DEFAULT_DOG_IMAGE, formatDogAge, handleDogImageError } from '@/lib/formatters';

export default function PerrosPage() {
  const { toast, confirmAction } = useToast();
  const [dogs, setDogs] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [editingDogId, setEditingDogId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'adopted'>('all');

  const emptyForm = {
    name: '',
    photo_url: '',
    breed: '',
    color: '',
    age_months: '',
    size: '',
    energy_level: '',
    temperament: '',
    health_status: '',
    is_adopted: false,
    good_with_kids: false,
    good_with_other_dogs: false,
    good_with_cats: false,
    experience_level_required: 'Apto para primerizos',
    housing_type_recommended: 'Casa chica (patio chico/sin patio)'
  };

  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const qParam = new URLSearchParams(window.location.search).get('q');
      if (qParam) setSearchQuery(qParam);
    }
    fetchDogs();
  }, []);

  const fetchDogs = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('dogs')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast('Error cargando perritos: ' + error.message, 'error');
    } else {
      setDogs(data || []);
    }
    setLoading(false);
  };

  const openEditModal = (dog: any) => {
    setEditingDogId(dog.id);
    setFormData({
      name: dog.name || '',
      photo_url: dog.photo_url || '',
      breed: dog.breed || '',
      color: dog.color || '',
      age_months: dog.age_months !== null && dog.age_months !== undefined ? dog.age_months.toString() : '',
      size: dog.size || '',
      energy_level: dog.energy_level || '',
      temperament: dog.temperament || '',
      health_status: dog.health_status || '',
      is_adopted: dog.is_adopted || false,
      good_with_kids: dog.good_with_kids || false,
      good_with_other_dogs: dog.good_with_other_dogs || false,
      good_with_cats: dog.good_with_cats || false,
      experience_level_required: dog.experience_level_required || 'Apto para primerizos',
      housing_type_recommended: dog.housing_type_recommended || 'Casa chica (patio chico/sin patio)'
    });
    setImageFile(null);
    setImagePreview(dog.photo_url || '');
    setIsModalOpen(true);
  };

  const handleNewClick = () => {
    setEditingDogId(null);
    setFormData(emptyForm);
    setImageFile(null);
    setImagePreview('');
    setIsModalOpen(true);
  };

  const toggleAdopted = async (dogId: string, currentStatus: boolean) => {
    const nextStatus = !currentStatus;
    setDogs(prev => prev.map(d => d.id === dogId ? { ...d, is_adopted: nextStatus } : d));
    const { error } = await supabase.from('dogs').update({ is_adopted: nextStatus }).eq('id', dogId);
    if (error) {
      toast('Error al actualizar estado de adopción: ' + error.message, 'error');
      fetchDogs();
    } else {
      toast(nextStatus ? 'Perrito marcado como adoptado.' : 'Perrito marcado nuevamente como disponible.', 'success');
    }
  };

  const handleDeleteDog = async (dog: any) => {
    const ok = await confirmAction({
      title: 'Eliminar expediente',
      message: `¿Seguro que deseas eliminar a "${dog.name}" del catálogo? Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
      danger: true,
    });
    if (!ok) return;

    const { error } = await supabase.from('dogs').delete().eq('id', dog.id);
    if (error) {
      toast('No se pudo eliminar (puede tener solicitudes o historial asociado): ' + error.message, 'error');
    } else {
      setDogs(prev => prev.filter(d => d.id !== dog.id));
      toast(`Expediente de ${dog.name} eliminado.`, 'success');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData({ ...formData, [name]: checked });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('Selecciona un archivo de imagen válido (JPG, PNG, WEBP).', 'warning');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('La imagen no debe superar los 5 MB.', 'warning');
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadingImg(true);

    let finalPhotoUrl = formData.photo_url;

    if (imageFile) {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from('dogs')
        .upload(fileName, imageFile);

      if (uploadError) {
        toast('Error subiendo imagen: ' + uploadError.message, 'error');
        setUploadingImg(false);
        return;
      }

      const { data: { publicUrl } } = supabase.storage.from('dogs').getPublicUrl(fileName);
      finalPhotoUrl = publicUrl;
    }

    const parsedAge = formData.age_months !== '' ? Math.max(0, parseInt(formData.age_months, 10)) : null;

    const payload = {
      name: formData.name.trim(),
      photo_url: finalPhotoUrl || null,
      breed: formData.breed || null,
      color: formData.color || null,
      age_months: Number.isNaN(parsedAge as number) ? null : parsedAge,
      size: formData.size || null,
      energy_level: formData.energy_level || null,
      temperament: formData.temperament || null,
      health_status: formData.health_status || null,
      is_adopted: formData.is_adopted,
      good_with_kids: formData.good_with_kids,
      good_with_other_dogs: formData.good_with_other_dogs,
      good_with_cats: formData.good_with_cats,
      experience_level_required: formData.experience_level_required,
      housing_type_recommended: formData.housing_type_recommended
    };

    let error;
    if (editingDogId) {
      const { error: updateError } = await supabase.from('dogs').update(payload).eq('id', editingDogId);
      error = updateError;
    } else {
      const { error: insertError } = await supabase.from('dogs').insert([payload]);
      error = insertError;
    }

    if (error) {
      toast('Hubo un error al guardar: ' + error.message, 'error');
    } else {
      toast(editingDogId ? 'Expediente actualizado.' : 'Perrito registrado correctamente.', 'success');
      setIsModalOpen(false);
      setImageFile(null);
      setImagePreview('');
      setFormData(emptyForm);
      fetchDogs();
    }
    setUploadingImg(false);
  };

  const filteredDogs = dogs.filter(dog => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = (dog.name || '').toLowerCase().includes(q) || (dog.breed || '').toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (statusFilter === 'available') return !dog.is_adopted;
    if (statusFilter === 'adopted') return dog.is_adopted;
    return true;
  });

  return (
    <>
      <div className={styles.header}>
        <div>
          <h1 className="page-title">Expedientes de Perritos</h1>
          <p className="page-subtitle">Gestiona el catálogo de perros del refugio. Registra nuevos ingresos o actualiza su información.</p>
        </div>
        <button type="button" className={styles.btnPrimary} onClick={handleNewClick}>
          <Plus size={20} /> Nuevo Ingreso
        </button>
      </div>

      {/* TOOLBAR: Buscador y Filtros */}
      <div style={{ display: 'flex', gap: '0.85rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', background: 'white', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '0.6rem 1rem', flex: '1 1 220px', maxWidth: '420px' }}>
          <Search size={18} color="var(--text-muted)" style={{ marginRight: '8px', flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Buscar por nombre o raza..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.9rem', fontFamily: 'inherit' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {(['all', 'available', 'adopted'] as const).map(f => (
            <button
              key={f}
              type="button"
              onClick={() => setStatusFilter(f)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '20px',
                border: '1px solid',
                borderColor: statusFilter === f ? 'var(--primary-orange)' : 'var(--border-color)',
                backgroundColor: statusFilter === f ? 'var(--primary-orange-light)' : 'white',
                color: statusFilter === f ? 'var(--primary-orange)' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                fontFamily: 'inherit'
              }}
            >
              {f === 'all' ? 'Todos' : f === 'available' ? 'Disponibles' : 'Adoptados'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className={styles.grid}>
          {[1, 2, 3, 4].map(i => <div key={i} className="skeleton-box" style={{ height: '330px' }} />)}
        </div>
      ) : filteredDogs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          <Dog size={56} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', color: 'var(--text-dark)' }}>Sin resultados</h3>
          <p>No se encontraron perros con los filtros actuales.</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {filteredDogs.map(dog => (
            <div key={dog.id} className={styles.card} style={{ position: 'relative', display: 'flex', flexDirection: 'column' }}>
              <div style={{ position: 'relative' }}>
                <img
                  src={dog.photo_url || DEFAULT_DOG_IMAGE}
                  alt={dog.name}
                  onError={handleDogImageError}
                  className={styles.cardImg}
                />
                <span style={{
                  position: 'absolute',
                  top: '10px',
                  right: '10px',
                  backgroundColor: dog.is_adopted ? '#10b981' : 'var(--primary-orange)',
                  color: 'white',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '12px',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                }}>
                  {dog.is_adopted ? '✓ Adoptado' : 'En Adopción'}
                </span>
              </div>

              <div className={styles.cardBody} style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                <div className={styles.cardTitle}>
                  <span>{dog.name}</span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button type="button" onClick={() => openEditModal(dog)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }} title="Editar expediente">
                      <Edit2 size={16} />
                    </button>
                    <button type="button" onClick={() => handleDeleteDog(dog)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '4px' }} title="Eliminar expediente">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                  {dog.size && <span className={styles.tag}>{dog.size}</span>}
                  {dog.age_months !== null && dog.age_months !== undefined && <span className={styles.tag}>{formatDogAge(dog.age_months)}</span>}
                  {dog.good_with_kids && <span className={styles.tag} style={{ background: 'var(--success-green-light)', color: 'var(--success-green)', borderColor: 'var(--success-green)' }}>Apto niños</span>}
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '1rem' }}>
                  <strong>Raza:</strong> {dog.breed || 'Mestizo'} | <strong>Color:</strong> {dog.color || 'No especificado'}<br />
                  <strong>Temperamento:</strong> {dog.temperament || 'No especificado'}<br />
                  <strong>Salud:</strong> {dog.health_status || 'No especificado'}
                </p>

                <div style={{ marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid var(--border-color)' }}>
                  <button
                    type="button"
                    onClick={() => toggleAdopted(dog.id, !!dog.is_adopted)}
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      borderRadius: '8px',
                      border: '1px solid',
                      borderColor: dog.is_adopted ? '#cbd5e1' : '#10b981',
                      backgroundColor: dog.is_adopted ? '#f8fafc' : '#ecfdf5',
                      color: dog.is_adopted ? '#64748b' : '#047857',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'inherit'
                    }}
                  >
                    {dog.is_adopted ? 'Desmarcar Adoptado' : 'Marcar como Adoptado'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Nuevo / Editar Perrito */}
      {isModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsModalOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', alignItems: 'center' }}>
              <h2>{editingDogId ? 'Editar Expediente' : 'Registrar Nuevo Perrito'}</h2>
              <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={24} /></button>
            </div>

            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Ingresa los datos del perro. Los campos de convivencia ayudan al algoritmo de Matching IA a encontrar su mejor familia.
            </p>

            <form onSubmit={handleSubmit}>
              <div className={styles.formGroup}>
                <label>Nombre del perro *</label>
                <input type="text" name="name" required value={formData.name} onChange={handleInputChange} placeholder="Ej. Luna" />
              </div>

              <div className={styles.formGroup}>
                <label>Fotografía del Perro (máx. 5 MB)</label>
                {imagePreview && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                    <img
                      src={imagePreview}
                      alt="Vista previa"
                      onError={handleDogImageError}
                      style={{ width: '76px', height: '76px', borderRadius: '10px', objectFit: 'cover', objectPosition: 'center 20%', border: '1px solid #e2e8f0' }}
                    />
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {imageFile ? `Nueva foto: ${imageFile.name}` : 'Foto actual del expediente'}
                    </span>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={handleFileChange} />
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formGroup}>
                  <label>Raza</label>
                  <input type="text" name="breed" list="breedOptions" value={formData.breed} onChange={handleInputChange} placeholder="Escribe o selecciona..." />
                  <datalist id="breedOptions">
                    <option value="Mestizo Pequeño" />
                    <option value="Mestizo Mediano" />
                    <option value="Mestizo Grande" />
                    <option value="Cruza de Labrador" />
                    <option value="Cruza de Pitbull/Terrier" />
                    <option value="Cruza de Pastor Alemán" />
                    <option value="Cruza de Husky" />
                    <option value="Cruza de Chihuahua" />
                    <option value="Cruza de Poodle/Doodle" />
                    <option value="Beagle" />
                    <option value="Border Collie" />
                    <option value="Boxer" />
                    <option value="Bulldog Francés" />
                    <option value="Chihuahua" />
                    <option value="Cocker Spaniel" />
                    <option value="Dachshund (Salchicha)" />
                    <option value="Golden Retriever" />
                    <option value="Husky Siberiano" />
                    <option value="Labrador Retriever" />
                    <option value="Pastor Alemán" />
                    <option value="Pitbull" />
                    <option value="Pomerania" />
                    <option value="Pug" />
                    <option value="Schnauzer" />
                    <option value="Shih Tzu" />
                    <option value="Yorkshire Terrier" />
                  </datalist>
                </div>

                <div className={styles.formGroup}>
                  <label>Color dominante</label>
                  <select name="color" value={formData.color} onChange={handleInputChange}>
                    <option value="">Selecciona Color</option>
                    <option value="Negro">Negro</option>
                    <option value="Blanco">Blanco</option>
                    <option value="Café / Canela">Café / Canela</option>
                    <option value="Manchado (Blanco y Negro/Café)">Manchado (Blanco y Negro/Café)</option>
                    <option value="Atigrado (Brindle)">Atigrado (Brindle)</option>
                    <option value="Gris / Cenizo">Gris / Cenizo</option>
                    <option value="Otro">Otro</option>
                  </select>
                </div>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formGroup}>
                  <label>Edad estimada (meses)</label>
                  <input type="number" min="0" name="age_months" value={formData.age_months} onChange={handleInputChange} placeholder="Ej. 24 (para 2 años)" />
                </div>

                <div className={styles.formGroup}>
                  <label>Tamaño</label>
                  <select name="size" value={formData.size} onChange={handleInputChange}>
                    <option value="">Desconocido</option>
                    <option value="Pequeño (<10kg)">Pequeño (&lt;10kg)</option>
                    <option value="Mediano (10-25kg)">Mediano (10-25kg)</option>
                    <option value="Grande (>25kg)">Grande (&gt;25kg)</option>
                  </select>
                </div>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formGroup}>
                  <label>Nivel de Energía</label>
                  <select name="energy_level" value={formData.energy_level} onChange={handleInputChange}>
                    <option value="">Desconocido</option>
                    <option value="Bajo">Bajo</option>
                    <option value="Moderado">Moderado</option>
                    <option value="Alto">Alto</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label>Convivencia (Matching IA)</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 400, color: 'var(--text-dark)' }}>
                      <input type="checkbox" name="good_with_kids" checked={formData.good_with_kids} onChange={handleInputChange} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                      Bueno con Niños
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 400, color: 'var(--text-dark)' }}>
                      <input type="checkbox" name="good_with_other_dogs" checked={formData.good_with_other_dogs} onChange={handleInputChange} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                      Bueno con otros Perros
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 400, color: 'var(--text-dark)' }}>
                      <input type="checkbox" name="good_with_cats" checked={formData.good_with_cats} onChange={handleInputChange} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                      Bueno con Gatos
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: '#16a34a', marginTop: '4px' }}>
                      <input type="checkbox" name="is_adopted" checked={formData.is_adopted} onChange={handleInputChange} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                      Perro Adoptado (En Familia)
                    </label>
                  </div>
                </div>
              </div>

              <div className={styles.formRow2} style={{ marginTop: '0.5rem' }}>
                <div className={styles.formGroup}>
                  <label>Temperamento</label>
                  <select name="temperament" value={formData.temperament} onChange={handleInputChange}>
                    <option value="">Selecciona Temperamento</option>
                    <option value="Juguetón/Activo">Juguetón/Activo</option>
                    <option value="Tranquilo/Calmo">Tranquilo/Calmo</option>
                    <option value="Cariñoso/Encimoso">Cariñoso/Encimoso</option>
                    <option value="Protector/Alerta">Protector/Alerta</option>
                    <option value="Tímido/Asustadizo">Tímido/Asustadizo</option>
                    <option value="Independiente">Independiente</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label>Experiencia Requerida</label>
                  <select name="experience_level_required" value={formData.experience_level_required} onChange={handleInputChange}>
                    <option value="Apto para primerizos">Apto para primerizos</option>
                    <option value="Requiere experiencia">Requiere experiencia</option>
                  </select>
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>Espacio Recomendado / Vivienda</label>
                <select name="housing_type_recommended" value={formData.housing_type_recommended} onChange={handleInputChange}>
                  <option value="Departamento / Espacio chico">Departamento / Espacio chico</option>
                  <option value="Casa chica (patio chico/sin patio)">Casa chica (patio chico/sin patio)</option>
                  <option value="Casa grande (patio amplio/jardín)">Casa grande (patio amplio/jardín)</option>
                </select>
              </div>

              <div className={styles.formGroup}>
                <label>Estado de Salud</label>
                <select name="health_status" value={formData.health_status} onChange={handleInputChange}>
                  <option value="">Selecciona Estado de Salud</option>
                  <option value="Completamente Sano">Completamente Sano</option>
                  <option value="En Tratamiento (Leve)">En Tratamiento (Leve)</option>
                  <option value="Condición Crónica / Especial">Condición Crónica / Especial</option>
                  <option value="Recuperándose de Cirugía">Recuperándose de Cirugía</option>
                  <option value="Vacunas / Desparasitación Pendiente">Vacunas / Desparasitación Pendiente</option>
                </select>
              </div>

              <div style={{ marginTop: '1.75rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} style={{ padding: '0.75rem 1.25rem', background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 600, color: 'var(--text-muted)', fontFamily: 'inherit' }}>
                  Cancelar
                </button>
                <button type="submit" className={styles.btnPrimary} disabled={uploadingImg}>
                  {uploadingImg ? 'Guardando...' : 'Guardar Expediente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
