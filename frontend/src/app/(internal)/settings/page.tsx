'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Save, User, Lock, Mail } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

export default function SettingsPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    full_name: '',
    email: '',
  });

  const [passwords, setPasswords] = useState({
    new_password: '',
    confirm_password: ''
  });

  useEffect(() => {
    async function fetchUser() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setProfile(prev => ({ ...prev, email: session.user.email || '' }));
        const { data: p } = await supabase.from('profiles').select('full_name').eq('id', session.user.id).single();
        if (p) setProfile(prev => ({ ...prev, full_name: p.full_name || '' }));
      }
      setLoading(false);
    }
    fetchUser();
  }, []);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
  };

  const saveProfile = async () => {
    if (!profile.full_name.trim()) {
      toast('El nombre completo no puede estar vacío.', 'warning');
      return;
    }

    if (passwords.new_password) {
      if (passwords.new_password.length < 6) {
        toast('La nueva contraseña debe tener al menos 6 caracteres.', 'warning');
        return;
      }
      if (passwords.new_password !== passwords.confirm_password) {
        toast('Las contraseñas no coinciden.', 'error');
        return;
      }
    }

    setSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setSaving(false);
      return;
    }

    const { error: profileError } = await supabase
      .from('profiles')
      .update({ full_name: profile.full_name.trim() })
      .eq('id', session.user.id);

    if (profileError) {
      toast('Error al actualizar nombre: ' + profileError.message, 'error');
      setSaving(false);
      return;
    }

    if (passwords.new_password) {
      const { error: authError } = await supabase.auth.updateUser({
        password: passwords.new_password
      });
      if (authError) {
        toast('Error al actualizar contraseña: ' + authError.message, 'error');
        setSaving(false);
        return;
      }
    }

    window.dispatchEvent(new Event('huellitas:profile-updated'));
    toast('Configuración guardada exitosamente.', 'success');
    setPasswords({ new_password: '', confirm_password: '' });
    setSaving(false);
  };

  if (loading) {
    return (
      <div style={{ maxWidth: '800px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="skeleton-box" style={{ height: '48px', width: '280px' }} />
        <div className="skeleton-box" style={{ height: '160px' }} />
        <div className="skeleton-box" style={{ height: '220px' }} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px' }}>
      <h1 className="page-title">Configuración de Cuenta</h1>
      <p className="page-subtitle" style={{ marginBottom: '1.5rem' }}>Modifica tu nombre visible y actualiza tu contraseña de acceso.</p>

      <div style={{ backgroundColor: 'var(--panel-bg)', borderRadius: '16px', padding: '1.5rem', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.15rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-dark)' }}>
          <User size={20} color="var(--primary-orange)" /> Perfil Público
        </h2>

        <div>
          <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-dark)' }}>Nombre Completo</label>
          <input
            type="text"
            name="full_name"
            value={profile.full_name}
            onChange={handleProfileChange}
            style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.95rem', fontFamily: 'inherit' }}
          />
        </div>
      </div>

      <div style={{ backgroundColor: 'var(--panel-bg)', borderRadius: '16px', padding: '1.5rem', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.15rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-dark)' }}>
          <Lock size={20} color="var(--primary-orange)" /> Seguridad y Acceso
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.25rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-dark)' }}>
              Correo Electrónico <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>(No editable por seguridad)</span>
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--border-color)', backgroundColor: '#f8fafc', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              <Mail size={16} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{profile.email}</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-dark)' }}>Nueva Contraseña</label>
              <input
                type="password"
                name="new_password"
                value={passwords.new_password}
                onChange={handlePasswordChange}
                placeholder="Mínimo 6 caracteres"
                style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.95rem', fontFamily: 'inherit' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-dark)' }}>Confirmar Contraseña</label>
              <input
                type="password"
                name="confirm_password"
                value={passwords.confirm_password}
                onChange={handlePasswordChange}
                placeholder="Repite la contraseña"
                style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.95rem', fontFamily: 'inherit' }}
              />
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={saveProfile}
          disabled={saving}
          style={{
            backgroundColor: 'var(--primary-orange)', color: 'white', padding: '0.75rem 1.75rem',
            borderRadius: '10px', border: 'none', fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '8px', opacity: saving ? 0.7 : 1, fontFamily: 'inherit'
          }}>
          <Save size={18} /> {saving ? 'Guardando...' : 'Guardar Cambios'}
        </button>
      </div>
    </div>
  );
}
