'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Dog, Home, User, CheckCircle, LogOut, AlertCircle, ArrowLeft } from 'lucide-react';
import styles from './onboarding.module.css';

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [formData, setFormData] = useState({
    housing_type: 'Departamento / Espacio chico',
    has_kids: false,
    has_dogs: false,
    has_cats: false,
    adults_only: false,
    activity_level: 'Moderado (Paseos diarios, juego en casa)',
    preferred_size: 'Mediano (10-25kg)',
    preferred_age_group: 'Cualquiera',
    experience_level: 'Soy primerizo (No tengo experiencia)',
  });

  const handleLogout = async () => {
    await supabase.auth.signOut();
    if (typeof window !== 'undefined') {
      sessionStorage.clear();
    }
    router.push('/login');
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user }, error }) => {
      if (error || !user) {
        handleLogout();
        return;
      }
      const searchParams = new URLSearchParams(window.location.search);
      const edit = searchParams.get('edit') === 'true';
      setIsEditMode(edit);

      supabase.from('user_preferences').select('*').eq('user_id', user.id).single().then(({ data }) => {
        if (data) {
          if (!edit) {
            router.push('/mi-cuenta');
            return;
          }
          const normalizeActivity = (val?: string) => {
            const v = (val || '').toLowerCase();
            if (v.includes('bajo')) return 'Bajo (Tranquila, paseos cortos)';
            if (v.includes('alto')) return 'Alto (Súper activa, salir a correr, excursiones)';
            return 'Moderado (Paseos diarios, juego en casa)';
          };
          const adultsOnly = !data.has_kids && !data.has_dogs && !data.has_cats;
          setFormData({
            housing_type: data.housing_type || 'Departamento / Espacio chico',
            has_kids: Boolean(data.has_kids),
            has_dogs: Boolean(data.has_dogs),
            has_cats: Boolean(data.has_cats),
            adults_only: adultsOnly,
            activity_level: normalizeActivity(data.activity_level),
            preferred_size: data.preferred_size || 'Mediano (10-25kg)',
            preferred_age_group: data.preferred_age_group || 'Cualquiera',
            experience_level: data.experience_level || 'Soy primerizo (No tengo experiencia)',
          });
        }
      });
    });
  }, [router]);

  const handleNext = () => {
    setErrorMsg('');
    setStep(s => Math.min(s + 1, 4));
  };
  const handlePrev = () => {
    setErrorMsg('');
    setStep(s => Math.max(s - 1, 1));
  };

  const handleChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      if (name === 'adults_only') {
        if (checked) {
          setFormData(prev => ({ ...prev, adults_only: true, has_kids: false, has_dogs: false, has_cats: false }));
        } else {
          setFormData(prev => ({ ...prev, adults_only: false }));
        }
      } else {
        setFormData(prev => ({ ...prev, [name]: checked, adults_only: checked ? false : prev.adults_only }));
      }
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    setErrorMsg('');
    const { data: { user }, error: userErr } = await supabase.auth.getUser();
    if (userErr || !user) {
      handleLogout();
      return;
    }

    const { adults_only, ...dbData } = formData;

    const { error } = await supabase.from('user_preferences').upsert({
      user_id: user.id,
      ...dbData
    });

    setLoading(false);
    if (!error) {
      router.push('/mi-cuenta');
    } else {
      if (error.message.includes('foreign key constraint') || error.message.includes('user_preferences_user_id_fkey')) {
        await handleLogout();
      } else {
        setErrorMsg('Error guardando preferencias: ' + error.message);
      }
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.progress}>
          <div className={styles.progressBar} style={{ width: `${(step / 4) * 100}%` }}></div>
        </div>

        <div className={styles.topBar}>
          <span className={styles.stepBadge}>Paso {step} de 4</span>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {isEditMode && (
              <Link href="/mi-cuenta" className={styles.logoutBtn} style={{ textDecoration: 'none' }}>
                <ArrowLeft size={15} /> Volver
              </Link>
            )}
            <button type="button" onClick={handleLogout} className={styles.logoutBtn} title="Cerrar Sesión">
              <LogOut size={15} /> Cerrar Sesión
            </button>
          </div>
        </div>

        <div className={styles.header}>
          <Dog size={32} color="var(--primary-orange)" />
          <h1>Huellita Match AI</h1>
          <p>
            {isEditMode
              ? 'Actualiza tus preferencias para recalcular tu compatibilidad con nuestros peludos.'
              : 'Ayúdanos a encontrar tu compañero ideal respondiendo unas breves preguntas.'}
          </p>
        </div>

        {errorMsg && (
          <div className={styles.errorBanner}>
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className={styles.stepContent}>
          {step === 1 && (
            <div className={styles.step}>
              <h2><Home /> Sobre tu hogar</h2>
              <div className={styles.formGroup}>
                <label>¿Dónde vives?</label>
                <select name="housing_type" value={formData.housing_type} onChange={handleChange}>
                  <option value="Departamento / Espacio chico">Departamento / Espacio chico</option>
                  <option value="Casa chica (patio chico/sin patio)">Casa chica (patio chico/sin patio)</option>
                  <option value="Casa grande (patio amplio/jardín)">Casa grande (patio amplio/jardín)</option>
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>¿Con quién convivirá el perrito? (Selecciona las que apliquen)</label>
                <label className={styles.checkboxLabel}>
                  <input type="checkbox" name="has_kids" checked={formData.has_kids} onChange={handleChange} />
                  Hay niños pequeños en casa
                </label>
                <label className={styles.checkboxLabel}>
                  <input type="checkbox" name="has_dogs" checked={formData.has_dogs} onChange={handleChange} />
                  Tengo otros perros
                </label>
                <label className={styles.checkboxLabel}>
                  <input type="checkbox" name="has_cats" checked={formData.has_cats} onChange={handleChange} />
                  Tengo gatos
                </label>
                <label className={styles.checkboxLabel}>
                  <input type="checkbox" name="adults_only" checked={formData.adults_only} onChange={handleChange} />
                  Solo adultos (Sin niños ni otras mascotas)
                </label>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className={styles.step}>
              <h2><User /> Tu estilo de vida</h2>
              <div className={styles.formGroup}>
                <label>¿Cómo es tu nivel de actividad y rutina diaria?</label>
                <select name="activity_level" value={formData.activity_level} onChange={handleChange}>
                  <option value="Bajo (Tranquila, paseos cortos)">Bajo (Tranquila, paseos cortos)</option>
                  <option value="Moderado (Paseos diarios, juego en casa)">Moderado (Paseos diarios, juego en casa)</option>
                  <option value="Alto (Súper activa, salir a correr, excursiones)">Alto (Súper activa, salir a correr, excursiones)</option>
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>¿Tienes experiencia previa teniendo perros?</label>
                <select name="experience_level" value={formData.experience_level} onChange={handleChange}>
                  <option value="Soy primerizo (No tengo experiencia)">Soy primerizo (No tengo experiencia)</option>
                  <option value="Tengo experiencia previa">Tengo experiencia previa</option>
                </select>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className={styles.step}>
              <h2><Dog /> Preferencias del perrito</h2>
              <div className={styles.formGroup}>
                <label>¿Qué tamaño prefieres?</label>
                <select name="preferred_size" value={formData.preferred_size} onChange={handleChange}>
                  <option value="Pequeño (<10kg)">Pequeño (&lt;10kg)</option>
                  <option value="Mediano (10-25kg)">Mediano (10-25kg)</option>
                  <option value="Grande (>25kg)">Grande (&gt;25kg)</option>
                  <option value="Sin preferencia">Sin preferencia</option>
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>¿Qué edad te gustaría que tuviera?</label>
                <select name="preferred_age_group" value={formData.preferred_age_group} onChange={handleChange}>
                  <option value="Cachorro (0-12m)">Cachorro (0-12m)</option>
                  <option value="Joven (1-3a)">Joven (1-3a)</option>
                  <option value="Adulto (3-7a)">Adulto (3-7a)</option>
                  <option value="Senior (>7a)">Senior (&gt;7a)</option>
                  <option value="Cualquiera">Cualquiera</option>
                </select>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className={styles.step}>
              <h2><CheckCircle color="var(--success-green)" /> Todo listo</h2>
              <p className={styles.finalText}>
                Nuestra Inteligencia Artificial usará tu perfil para buscar a los perritos con mayor porcentaje de compatibilidad. ¡Prepárate para conocer a tu nuevo mejor amigo!
              </p>
            </div>
          )}
        </div>

        <div className={styles.footer}>
          {step > 1 && (
            <button type="button" className={styles.btnSecondary} onClick={handlePrev}>Atrás</button>
          )}
          {step < 4 ? (
            <button type="button" className={styles.btnPrimary} onClick={handleNext}>Siguiente</button>
          ) : (
            <button type="button" className={styles.btnPrimary} onClick={handleSubmit} disabled={loading}>
              {loading ? 'Calculando...' : isEditMode ? 'Guardar Preferencias' : '¡Descubrir mi Match!'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
