'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, BrainCircuit, Activity, Zap, Server, ShieldCheck, Cpu } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

export default function AiMetricsDashboard() {
  const [todayTokens, setTodayTokens] = useState(0);
  const [totalTokens, setTotalTokens] = useState(0);
  const [todayRequests, setTodayRequests] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUsage() {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const { data } = await supabase
        .from('ai_usage')
        .select('total_tokens, created_at');

      if (data) {
        let allSum = 0;
        let daySum = 0;
        let dayCount = 0;
        data.forEach((row: any) => {
          const tokens = Number(row.total_tokens) || 0;
          allSum += tokens;
          if (row.created_at && new Date(row.created_at) >= startOfToday) {
            daySum += tokens;
            dayCount += 1;
          }
        });
        setTotalTokens(allSum);
        setTodayTokens(daySum);
        setTodayRequests(dayCount);
      }
      setLoading(false);
    }
    loadUsage();
  }, []);

  const MAX_DAILY_LIMIT = 100000;
  const percentage = Math.min(100, Math.round((todayTokens / MAX_DAILY_LIMIT) * 100));
  const remaining = Math.max(0, MAX_DAILY_LIMIT - todayTokens);

  const gpt4CostTotal = (totalTokens / 1000) * 0.03;

  return (
    <>
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Inteligencia Artificial</h1>
          <p className="page-subtitle">Métricas en tiempo real del motor openai/gpt-oss-20b en Groq</p>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* MODEL INFO */}
        <div className="bento-card col-span-2">
          <div className="bento-title"><BrainCircuit size={18} /> Arquitectura del Modelo</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', marginTop: '0.75rem' }}>
            <div style={{ flex: '1 1 240px', minWidth: 0, backgroundColor: '#f8fafc', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', wordBreak: 'break-word' }}>openai/gpt-oss-20b</h3>
              <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '4px' }}>Inferencia acelerada vía Groq Cloud</p>
              <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
                  <span style={{ color: '#475569', fontSize: '0.85rem' }}>Parámetros</span>
                  <span style={{ fontWeight: 700, color: '#0f172a', textAlign: 'right' }}>20 Billones (MoE)</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
                  <span style={{ color: '#475569', fontSize: '0.85rem' }}>Motor de Matching</span>
                  <span style={{ fontWeight: 700, color: '#0f172a', textAlign: 'right' }}>KNN Euclidiano</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ color: '#475569', fontSize: '0.85rem' }}>Arquitectura</span>
                  <span style={{ fontWeight: 700, color: '#0f172a', textAlign: 'right' }}>Transformer Optimizado</span>
                </div>
              </div>
            </div>

            <div style={{ flex: '1 1 240px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ backgroundColor: '#eff6ff', padding: '0.9rem', borderRadius: '12px', border: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ backgroundColor: '#3b82f6', color: 'white', padding: '9px', borderRadius: '8px', flexShrink: 0 }}><Zap size={18} /></div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, color: '#1e3a8a', fontSize: '0.92rem' }}>Inferencia Ultra Rápida</div>
                  <div style={{ fontSize: '0.8rem', color: '#1d4ed8' }}>Aceleración por hardware (Groq LPU)</div>
                </div>
              </div>
              <div style={{ backgroundColor: '#f0fdf4', padding: '0.9rem', borderRadius: '12px', border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ backgroundColor: '#22c55e', color: 'white', padding: '9px', borderRadius: '8px', flexShrink: 0 }}><Server size={18} /></div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, color: '#14532d', fontSize: '0.92rem' }}>Backend Serverless</div>
                  <div style={{ fontSize: '0.8rem', color: '#15803d' }}>Next.js API Routes en Vercel</div>
                </div>
              </div>
              <div style={{ backgroundColor: '#fef2f2', padding: '0.9rem', borderRadius: '12px', border: '1px solid #fecaca', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ backgroundColor: '#ef4444', color: 'white', padding: '9px', borderRadius: '8px', flexShrink: 0 }}><ShieldCheck size={18} /></div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, color: '#7f1d1d', fontSize: '0.92rem' }}>Privacidad de Datos</div>
                  <div style={{ fontSize: '0.8rem', color: '#b91c1c' }}>Conexión cifrada sin retención de chats</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* USAGE METRICS */}
        <div className="bento-card col-span-1">
          <div className="bento-title"><Activity size={18} /> Consumo de Tokens (Hoy)</div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', padding: '1.5rem 0' }}>
              <div className="skeleton-box" style={{ width: '140px', height: '140px', borderRadius: '50%' }} />
              <div className="skeleton-box" style={{ width: '100%', height: '40px' }} />
            </div>
          ) : (
            <>
              <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                <div style={{ position: 'relative', width: '145px', height: '145px', margin: '0 auto' }}>
                  <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#e2e8f0" strokeWidth="3" />
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="var(--primary-orange)" strokeWidth="3" strokeDasharray={`${percentage}, 100`} />
                  </svg>
                  <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a' }}>{percentage}%</div>
                    <div style={{ fontSize: '0.65rem', color: '#64748b' }}>USO DIARIO</div>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#64748b', fontSize: '0.85rem' }}>Tokens Hoy ({todayRequests} cons.)</span>
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>{todayTokens.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#64748b', fontSize: '0.85rem' }}>Límite Restante Hoy</span>
                  <span style={{ fontWeight: 700, color: '#10b981' }}>{remaining.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '0.6rem' }}>
                  <span style={{ color: '#64748b', fontSize: '0.85rem' }}>Acumulado Histórico</span>
                  <span style={{ fontWeight: 700, color: '#334155' }}>{totalTokens.toLocaleString()}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* FINANCIAL SAVINGS */}
        <div className="bento-card col-span-3">
          <div className="bento-title"><Sparkles size={18} /> Ahorro Financiero Acumulado vs GPT-4</div>
          <div className="stats-grid" style={{ marginTop: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
            <div className="stat-box" style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0' }}>
              <div className="icon-box" style={{ backgroundColor: '#f1f5f9', color: '#475569' }}><Cpu size={16} /></div>
              <div>
                <h3 style={{ color: '#0f172a' }}>$0.00 <span style={{ fontSize: '0.8rem' }}>USD</span></h3>
                <p style={{ color: '#64748b' }}>Costo Facturado (Groq)</p>
              </div>
            </div>
            <div className="stat-box" style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0' }}>
              <div className="icon-box" style={{ backgroundColor: '#fee2e2', color: '#ef4444' }}><Cpu size={16} /></div>
              <div>
                <h3 style={{ color: '#0f172a' }}>${gpt4CostTotal.toFixed(2)} <span style={{ fontSize: '0.8rem' }}>USD</span></h3>
                <p style={{ color: '#64748b' }}>Costo Equivalente GPT-4</p>
              </div>
            </div>
            <div className="stat-box" style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
              <div className="icon-box green" style={{ backgroundColor: '#16a34a', color: 'white' }}><Sparkles size={16} /></div>
              <div>
                <h3 style={{ color: '#166534' }}>${gpt4CostTotal.toFixed(2)} <span style={{ fontSize: '0.8rem' }}>USD</span></h3>
                <p style={{ color: '#15803d' }}>Ahorro Neto Acumulado</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
