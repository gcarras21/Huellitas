'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { FileBarChart2, Download, Printer } from 'lucide-react';
import styles from './reports.module.css';

export default function ReportsPage() {
  const [stats, setStats] = useState({
    totalDogs: 0,
    adoptedDogs: 0,
    pendingRequests: 0,
    totalUsers: 0
  });

  const [solicitudData, setSolicitudData] = useState<any[]>([]);
  const [sizeData, setSizeData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);

      const [cDogsRes, cAdoptedRes, cPendingRes, cUsersRes, reqsRes, dogsRes] = await Promise.all([
        supabase.from('dogs').select('*', { count: 'exact', head: true }),
        supabase.from('dogs').select('*', { count: 'exact', head: true }).eq('is_adopted', true),
        supabase.from('adoption_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('adoption_requests').select('status'),
        supabase.from('dogs').select('size'),
      ]);

      setStats({
        totalDogs: cDogsRes.count || 0,
        adoptedDogs: cAdoptedRes.count || 0,
        pendingRequests: cPendingRes.count || 0,
        totalUsers: cUsersRes.count || 0
      });

      if (reqsRes.data) {
        const counts: Record<string, number> = { pending: 0, reviewing: 0, interview: 0, approved: 0, rejected: 0 };
        reqsRes.data.forEach(r => { counts[r.status] = (counts[r.status] || 0) + 1; });
        setSolicitudData([
          { name: 'Recibidas', value: counts.pending },
          { name: 'Revisión', value: counts.reviewing },
          { name: 'Entrevista', value: counts.interview },
          { name: 'Aprobadas', value: counts.approved },
          { name: 'Rechazadas', value: counts.rejected }
        ]);
      }

      if (dogsRes.data) {
        const counts = { Pequeños: 0, Medianos: 0, Grandes: 0, 'Sin definir': 0 };
        dogsRes.data.forEach(d => {
          const s = (d.size || '').toLowerCase();
          if (!s) counts['Sin definir']++;
          else if (s.includes('pequeñ') || s.includes('chico') || s.includes('small')) counts.Pequeños++;
          else if (s.includes('grande') || s.includes('large')) counts.Grandes++;
          else counts.Medianos++;
        });
        setSizeData(
          Object.entries(counts)
            .filter(([, val]) => val > 0)
            .map(([name, value]) => ({ name, value }))
        );
      }

      setLoading(false);
    }
    loadData();
  }, []);

  const exportCsv = () => {
    const rows = [
      ['Métrica', 'Valor'],
      ['Total Perros en Sistema', stats.totalDogs],
      ['Perros Adoptados', stats.adoptedDogs],
      ['Solicitudes Pendientes', stats.pendingRequests],
      ['Usuarios en Comunidad', stats.totalUsers],
      ['', ''],
      ['Estado de Solicitud', 'Cantidad'],
      ...solicitudData.map(s => [s.name, s.value]),
      ['', ''],
      ['Tamaño de Perro', 'Cantidad'],
      ...sizeData.map(s => [s.name, s.value]),
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-huellitas-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const COLORS = ['#64748b', '#0284c7', '#8b5cf6', '#16a34a', '#ef4444'];
  const SIZE_COLORS = ['#ffc53d', '#ff7a00', '#d4380d', '#94a3b8'];

  return (
    <div className={styles.container}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ background: 'var(--primary-orange-light)', padding: '12px', borderRadius: '12px', color: 'var(--primary-orange)', flexShrink: 0 }}>
            <FileBarChart2 size={26} />
          </div>
          <div>
            <h1 className="page-title" style={{ marginBottom: 0 }}>Reportes y Estadísticas</h1>
            <p className="page-subtitle">Visualiza el impacto de la fundación en tiempo real.</p>
          </div>
        </div>

        <div className="no-print" style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={exportCsv}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.6rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#fff', color: '#334155', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            <Download size={16} /> Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.6rem 1rem', borderRadius: '10px', border: 'none', background: 'var(--primary-orange)', color: '#fff', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            <Printer size={16} /> Imprimir
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className={styles.kpiGrid}>
            {[1, 2, 3, 4].map(i => <div key={i} className="skeleton-box" style={{ height: '105px' }} />)}
          </div>
          <div className={styles.chartsGrid}>
            <div className="skeleton-box" style={{ height: '340px' }} />
            <div className="skeleton-box" style={{ height: '340px' }} />
          </div>
        </div>
      ) : (
        <>
          <div className={styles.kpiGrid}>
            <div className={styles.kpiCard}>
              <div className={styles.kpiTitle}>Total Perros en Sistema</div>
              <div className={styles.kpiValue}>{stats.totalDogs}</div>
            </div>
            <div className={styles.kpiCard}>
              <div className={styles.kpiTitle}>Perros Adoptados</div>
              <div className={styles.kpiValue} style={{ color: 'var(--success-green)' }}>{stats.adoptedDogs}</div>
            </div>
            <div className={styles.kpiCard}>
              <div className={styles.kpiTitle}>Solicitudes Pendientes</div>
              <div className={styles.kpiValue} style={{ color: 'var(--primary-orange)' }}>{stats.pendingRequests}</div>
            </div>
            <div className={styles.kpiCard}>
              <div className={styles.kpiTitle}>Usuarios (Comunidad)</div>
              <div className={styles.kpiValue}>{stats.totalUsers}</div>
            </div>
          </div>

          <div className={styles.chartsGrid}>
            <div className={styles.chartCard}>
              <div className={styles.chartTitle}>Estado de Solicitudes</div>
              <div style={{ width: '100%', height: '300px' }}>
                <ResponsiveContainer>
                  <BarChart data={solicitudData} margin={{ top: 20, right: 16, left: -12, bottom: 8 }}>
                    <XAxis dataKey="name" interval={0} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                      {solicitudData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={styles.chartCard}>
              <div className={styles.chartTitle}>Distribución por Tamaño</div>
              {sizeData.length === 0 ? (
                <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                  No hay perros registrados aún.
                </div>
              ) : (
                <div style={{ width: '100%', height: '300px' }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={sizeData}
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={96}
                        paddingAngle={4}
                        dataKey="value"
                        isAnimationActive={false}
                      >
                        {sizeData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={SIZE_COLORS[index % SIZE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
