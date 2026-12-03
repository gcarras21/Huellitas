'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, ShieldCheck, CheckCircle2, X, Sparkles } from 'lucide-react';

export default function DonarPage() {
  const [selectedAmount, setSelectedAmount] = useState<number | 'custom'>(500);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [showThankYouModal, setShowThankYouModal] = useState<boolean>(false);

  const finalAmount = selectedAmount === 'custom' ? Math.max(0, Number(customAmount) || 0) : selectedAmount;

  const handleDonateClick = () => {
    if (finalAmount <= 0) return;
    setShowThankYouModal(true);
  };

  return (
    <div style={{minHeight: '100vh', backgroundColor: '#fffcfb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Outfit, sans-serif', padding: '1.25rem'}}>
      <div style={{maxWidth: '560px', width: '100%', padding: '2rem 1.5rem', backgroundColor: 'white', borderRadius: '24px', boxShadow: '0 20px 40px rgba(0,0,0,0.06)', textAlign: 'center', border: '1px solid #f1f5f9'}}>
        
        <div style={{width: 72, height: 72, backgroundColor: 'var(--primary-orange-light, #fff5f0)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', color: 'var(--primary-orange, #ff7f50)'}}>
          <Heart size={36} fill="currentColor"/>
        </div>
        
        <h1 style={{fontSize: '2rem', fontWeight: 800, color: '#1e293b', marginBottom: '0.75rem', lineHeight: 1.2}}>
          Ayúdanos a seguir salvando vidas
        </h1>
        <p style={{fontSize: '1rem', color: '#64748b', lineHeight: 1.5, marginBottom: '2rem'}}>
          Tu donación apoya el rescate, rehabilitación médica y alimentación de los perritos mientras nuestra Inteligencia Artificial les encuentra su familia ideal.
        </p>

        {/* Botones de Montos */}
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1.25rem'}}>
          {[200, 500, 1000].map(amt => (
            <button
              key={amt}
              onClick={() => setSelectedAmount(amt)}
              type="button"
              style={{
                padding: '1.1rem 0.5rem',
                backgroundColor: selectedAmount === amt ? 'var(--primary-orange-light, #fff5f0)' : '#f8fafc',
                border: selectedAmount === amt ? '2px solid var(--primary-orange, #ff7f50)' : '2px solid #e2e8f0',
                borderRadius: '16px',
                fontSize: '1.3rem',
                fontWeight: 700,
                color: selectedAmount === amt ? 'var(--primary-orange, #ff7f50)' : '#1e293b',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              ${amt}
            </button>
          ))}
        </div>

        {/* Opción Otro Monto */}
        <div style={{marginBottom: '1.75rem'}}>
          <button
            type="button"
            onClick={() => setSelectedAmount('custom')}
            style={{
              background: 'none',
              border: 'none',
              color: selectedAmount === 'custom' ? 'var(--primary-orange, #ff7f50)' : '#64748b',
              fontWeight: 600,
              fontSize: '0.9rem',
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            {selectedAmount === 'custom' ? 'Ingresa el monto personalizado abajo' : '¿Deseas aportar otro monto?'}
          </button>
          {selectedAmount === 'custom' && (
            <div style={{marginTop: '0.75rem', display: 'flex', justifyContent: 'center'}}>
              <input
                type="number"
                min="1"
                placeholder="Ej. 350"
                value={customAmount}
                onChange={e => setCustomAmount(e.target.value)}
                style={{
                  width: '180px',
                  padding: '0.75rem 1rem',
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  textAlign: 'center',
                  borderRadius: '12px',
                  border: '2px solid var(--primary-orange, #ff7f50)',
                  outline: 'none'
                }}
                autoFocus
              />
            </div>
          )}
        </div>

        <button 
          type="button"
          onClick={handleDonateClick}
          disabled={finalAmount <= 0}
          style={{
            width: '100%', 
            padding: '1.1rem', 
            backgroundColor: 'var(--primary-orange, #ff7f50)', 
            color: 'white', 
            border: 'none', 
            borderRadius: '30px', 
            fontSize: '1.1rem', 
            fontWeight: 700, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            gap: '10px', 
            cursor: finalAmount <= 0 ? 'not-allowed' : 'pointer',
            opacity: finalAmount <= 0 ? 0.55 : 1,
            boxShadow: '0 4px 14px rgba(255, 127, 80, 0.35)', 
            marginBottom: '1.25rem',
            transition: 'transform 0.15s ease'
          }}
        >
          Aportar {finalAmount > 0 ? `$${finalAmount} MXN` : ''} <Heart size={20} fill="white" />
        </button>
        
        <p style={{fontSize: '0.8rem', color: '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'}}>
          <ShieldCheck size={16} color="#10b981"/> Donación voluntaria y transparente para el refugio.
        </p>
        
        <div style={{marginTop: '1.75rem'}}>
          <Link href="/" style={{color: 'var(--primary-orange, #ff7f50)', fontWeight: 600, textDecoration: 'none', fontSize: '0.95rem'}}>
            ← Volver al inicio
          </Link>
        </div>
      </div>

      {/* Modal Simbólico de Agradecimiento */}
      {showThankYouModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowThankYouModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1.25rem'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              backgroundColor: 'white',
              borderRadius: '24px',
              padding: '2.25rem 1.5rem',
              maxWidth: '480px',
              width: '100%',
              maxHeight: '90dvh',
              overflowY: 'auto',
              textAlign: 'center',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
            }}
          >
            <button 
              onClick={() => setShowThankYouModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#64748b'
              }}
            >
              <X size={18}/>
            </button>

            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: '#ecfdf5',
              color: '#10b981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem'
            }}>
              <CheckCircle2 size={36}/>
            </div>

            <h3 style={{fontSize: '1.5rem', fontWeight: 800, color: '#1e293b', marginBottom: '0.75rem'}}>
              ¡Gracias por tu apoyo! 🐾
            </h3>
            
            <p style={{fontSize: '0.95rem', color: '#64748b', lineHeight: 1.6, marginBottom: '1.5rem'}}>
              Has registrado tu intención de donar <strong>{finalAmount > 0 ? `$${finalAmount} MXN` : 'al refugio'}</strong>. En esta etapa piloto del sistema, las donaciones monetarias en línea son de registro simbólico.
            </p>

            <div style={{backgroundColor: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '12px', padding: '1rem', fontSize: '0.85rem', color: '#9a3412', textAlign: 'left', marginBottom: '1.5rem'}}>
              <strong>¿Deseas apoyar en especie o voluntariado?</strong>
              <div style={{marginTop: '4px'}}>
                Aceptamos croquetas, cobijas, platos y tiempo de paseo. Puedes comunicarte directamente con el equipo del refugio a través de la plataforma.
              </div>
            </div>

            <button
              onClick={() => setShowThankYouModal(false)}
              style={{
                width: '100%',
                padding: '0.85rem',
                backgroundColor: 'var(--primary-orange, #ff7f50)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: 'pointer'
              }}
            >
              Entendido, ¡muchas gracias!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
