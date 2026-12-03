'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Users, UserCircle, Shield, Mail, Edit2, X, Search, Key, Copy, Check } from 'lucide-react';
import styles from './usuarios.module.css';
import { useToast } from '@/components/ToastProvider';

export default function UsuariosPage() {
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentUserRole, setCurrentUserRole] = useState<string>('client');
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [newRole, setNewRole] = useState('client');

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('todos');

  const [generatedCode, setGeneratedCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [codeRole, setCodeRole] = useState('staff');

  const fetchProfiles = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      setCurrentUserId(session.user.id);
      const { data: prof } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
      if (prof) setCurrentUserRole(prof.role || 'client');
    }

    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (error) {
      toast('Error cargando usuarios: ' + error.message, 'error');
    } else if (data) {
      setProfiles(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProfiles();
  }, []);

  const filteredProfiles = profiles.filter(p => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (p.full_name || '').toLowerCase().includes(q) ||
      (p.email || '').toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q);
    const role = (p.role || 'client').toLowerCase();
    const matchesRole =
      roleFilter === 'todos' ||
      (roleFilter === 'staff' ? (role === 'staff' || role === 'employee') : role === roleFilter);
    return matchesSearch && matchesRole;
  });

  const openEditModal = (user: any) => {
    if (currentUserRole !== 'admin' && user.role === 'admin') {
      toast('No tienes permisos para editar a un Administrador.', 'warning');
      return;
    }
    setSelectedUser(user);
    setNewRole(user.role || 'client');
    setIsEditModalOpen(true);
  };

  const handleUpdateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    if (currentUserRole !== 'admin' && newRole === 'admin') {
      toast('Solo un Administrador puede asignar el rol de Administrador.', 'warning');
      return;
    }
    if (selectedUser.id === currentUserId && currentUserRole === 'admin' && newRole !== 'admin') {
      toast('No puedes quitarte tu propio rol de Administrador.', 'warning');
      return;
    }

    const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', selectedUser.id);
    if (error) {
      toast('Error actualizando rol: ' + error.message, 'error');
      return;
    }
    toast('Rol actualizado correctamente.', 'success');
    setIsEditModalOpen(false);
    fetchProfiles();
  };

  const handleGenerateCode = async () => {
    if (currentUserRole !== 'admin' && codeRole === 'admin') {
      toast('No puedes generar códigos de Administrador.', 'warning');
      return;
    }
    const code = `HUELLITAS-${codeRole.toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const { error } = await supabase.from('invitation_codes').insert([{ code, role: codeRole }]);
    if (error) {
      toast('Error generando código: ' + error.message, 'error');
      return;
    }
    setGeneratedCode(code);
    setCopied(false);
    toast('Código de invitación generado.', 'success');
  };

  const handleCopyCode = async () => {
    if (!generatedCode) return;
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      toast('Código copiado al portapapeles.', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast('No se pudo copiar automáticamente. Cópialo manualmente.', 'info');
    }
  };

  const getRoleBadge = (role: string) => {
    const r = role?.toLowerCase() || 'client';
    if (r === 'admin') return { bg: '#f3f0ff', color: '#722ed1', text: 'ADMINISTRADOR', icon: <Shield size={12} /> };
    if (r === 'supervisor') return { bg: '#f6ffed', color: '#52c41a', text: 'SUPERVISOR', icon: <Shield size={12} /> };
    if (r === 'staff' || r === 'employee') return { bg: '#e6f7ff', color: '#1890ff', text: 'STAFF', icon: <Users size={12} /> };
    return { bg: '#f1f5f9', color: '#64748b', text: 'ADOPTANTE', icon: null };
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Personal y Usuarios</h1>
          <p className="page-subtitle">Administra los accesos y roles del equipo de la fundación y adoptantes.</p>
        </div>
        <button type="button" className={styles.btnPrimary} style={{ width: 'auto' }} onClick={() => { setIsInviteModalOpen(true); setGeneratedCode(''); }}>
          <Key size={18} /> Generar Código
        </button>
      </div>

      <div style={{ display: 'flex', gap: '0.85rem', marginBottom: '1.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', background: 'white', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '0.55rem 0.9rem', flex: '1 1 240px', maxWidth: '400px', minWidth: '200px' }}>
          <Search size={18} color="var(--text-muted)" style={{ marginRight: '8px', flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Buscar por nombre o correo..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.9rem', fontFamily: 'inherit', minWidth: 0 }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'admin', label: 'Admin' },
            { id: 'supervisor', label: 'Supervisor' },
            { id: 'staff', label: 'Staff' },
            { id: 'client', label: 'Adoptantes' },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              style={{
                padding: '0.5rem 0.9rem',
                borderRadius: '20px',
                border: '1px solid',
                borderColor: roleFilter === tab.id ? 'var(--primary-orange)' : 'var(--border-color)',
                backgroundColor: roleFilter === tab.id ? 'var(--primary-orange-light)' : 'white',
                color: roleFilter === tab.id ? 'var(--primary-orange)' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '0.83rem',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ backgroundColor: 'var(--panel-bg)', borderRadius: '16px', border: '1px solid var(--border-color)', overflowX: 'auto' }}>
        <div style={{ minWidth: '580px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2.2fr 1.1fr 80px', padding: '0.9rem 1.25rem', backgroundColor: '#f9f9f9', borderBottom: '1px solid var(--border-color)', fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <div>USUARIO</div>
            <div>ROL</div>
            <div style={{ textAlign: 'right' }}>ACCIÓN</div>
          </div>

          {loading ? (
            <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[1, 2, 3].map(i => <div key={i} className="skeleton-box" style={{ height: '56px' }} />)}
            </div>
          ) : filteredProfiles.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>No se encontraron usuarios con esos filtros.</div>
          ) : (
            filteredProfiles.map(profile => {
              const badge = getRoleBadge(profile.role);
              const isMe = profile.id === currentUserId;
              return (
                <div key={profile.id} style={{ display: 'grid', gridTemplateColumns: '2.2fr 1.1fr 80px', padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-color)', alignItems: 'center', backgroundColor: isMe ? '#fffaf5' : 'transparent' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--primary-orange-light)', color: 'var(--primary-orange)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <UserCircle size={24} />
                    </div>
                    <div style={{ minWidth: 0, overflow: 'hidden' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-dark)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        {profile.full_name || 'Usuario sin nombre'} {isMe && <span style={{ fontSize: '0.75rem', color: 'var(--primary-orange)', fontWeight: 600 }}>(Tú)</span>}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        <Mail size={12} style={{ flexShrink: 0 }} /> {profile.email || `ID: ${profile.id.substring(0, 8)}`}
                      </div>
                    </div>
                  </div>

                  <div>
                    <span style={{
                      padding: '4px 10px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 700,
                      backgroundColor: badge.bg, color: badge.color, display: 'inline-flex', alignItems: 'center', gap: '4px'
                    }}>
                      {badge.icon} {badge.text}
                    </span>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <button type="button" className={styles.btnSecondary} onClick={() => openEditModal(profile)} title="Cambiar Rol">
                      <Edit2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modal para Editar Rol */}
      {isEditModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsEditModalOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()} style={{ maxHeight: '90dvh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h2 style={{ fontWeight: 700 }}>Editar Rol de Usuario</h2>
              <button type="button" onClick={() => setIsEditModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}><X /></button>
            </div>

            <div style={{ marginBottom: '1.25rem', padding: '1rem', background: '#f8fafc', borderRadius: '10px' }}>
              <div style={{ fontWeight: 600 }}>{selectedUser?.full_name || 'Usuario'}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>{selectedUser?.email || selectedUser?.id}</div>
            </div>

            <form onSubmit={handleUpdateRole} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '8px', fontWeight: 600 }}>Asignar Nuevo Rol</label>
                <select value={newRole} onChange={e => setNewRole(e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'inherit', fontWeight: 600 }}>
                  <option value="client">Adoptante</option>
                  <option value="staff">Staff (Operativo)</option>
                  <option value="supervisor">Supervisor</option>
                  {currentUserRole === 'admin' && <option value="admin">Administrador Total</option>}
                </select>
              </div>
              <button type="submit" className={styles.btnPrimary}>
                Guardar Cambios
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Invitación */}
      {isInviteModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsInviteModalOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()} style={{ maxHeight: '90dvh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h2 style={{ fontWeight: 700 }}>Generar Código de Invitación</h2>
              <button type="button" onClick={() => setIsInviteModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}><X /></button>
            </div>

            <p style={{ fontSize: '0.9rem', color: 'var(--text-dark)', marginBottom: '1.25rem', lineHeight: '1.5' }}>
              Genera un código para pasárselo a un nuevo miembro del equipo. Al registrarse e ingresarlo, recibirá el rol asignado automáticamente.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Rol a otorgar:</label>
                <select value={codeRole} onChange={e => setCodeRole(e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'inherit' }}>
                  <option value="staff">Staff (Operativo)</option>
                  <option value="supervisor">Supervisor</option>
                  {currentUserRole === 'admin' && <option value="admin">Administrador Total</option>}
                </select>
              </div>

              <button type="button" onClick={handleGenerateCode} className={styles.btnPrimary} style={{ width: '100%' }}>
                Generar Código
              </button>
            </div>

            {generatedCode && (
              <div style={{ background: '#f6ffed', border: '1px solid #b7eb8f', padding: '1rem', borderRadius: '12px', textAlign: 'center' }}>
                <div style={{ fontSize: '0.78rem', color: '#389e0d', fontWeight: 700, marginBottom: '6px' }}>CÓDIGO GENERADO EXITOSAMENTE</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#237804', letterSpacing: '1.5px', wordBreak: 'break-all' }}>{generatedCode}</div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  style={{ marginTop: '0.75rem', padding: '0.45rem 1rem', borderRadius: '8px', border: '1px solid #95de64', background: '#fff', color: '#237804', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', fontFamily: 'inherit' }}
                >
                  {copied ? <><Check size={14} /> Copiado</> : <><Copy size={14} /> Copiar código</>}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
