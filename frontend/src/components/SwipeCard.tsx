'use client';

import React, { useState } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { Info } from 'lucide-react';
import { DEFAULT_DOG_IMAGE, formatDogAge, handleDogImageError } from '@/lib/formatters';

interface DogProps {
  id: string;
  name: string;
  photo_url: string;
  match_percentage: number;
  age_months: number;
  breed: string;
  size: string;
  energy_level: string;
}

interface SwipeCardProps {
  dog: DogProps;
  onSwipe: (direction: 'left' | 'right', dogId: string) => void;
  onInfo: (dog: DogProps) => void;
}

export default function SwipeCard({ dog, onSwipe, onInfo }: SwipeCardProps) {
  const [exitX, setExitX] = useState<number | string>(0);
  const x = useMotionValue(0);

  const rotate = useTransform(x, [-200, 200], [-22, 22]);
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0]);

  const likeOpacity = useTransform(x, [20, 100], [0, 1]);
  const nopeOpacity = useTransform(x, [-20, -100], [0, 1]);

  const handleDragEnd = (_event: any, info: any) => {
    const swipeThreshold = 100;
    if (info.offset.x > swipeThreshold) {
      setExitX(1000);
      onSwipe('right', dog.id);
    } else if (info.offset.x < -swipeThreshold) {
      setExitX(-1000);
      onSwipe('left', dog.id);
    }
  };

  return (
    <motion.div
      style={{
        x,
        rotate,
        opacity,
        position: 'absolute',
        width: '100%',
        height: '100%',
        cursor: 'grab',
      }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={handleDragEnd}
      whileTap={{ cursor: 'grabbing' }}
      animate={{ x: exitX, opacity: exitX ? 0 : 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <div style={{
        width: '100%',
        height: '100%',
        borderRadius: '24px',
        backgroundColor: '#1e293b',
        boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <img
          src={dog.photo_url || DEFAULT_DOG_IMAGE}
          alt={dog.name}
          onError={handleDogImageError}
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center 20%',
            display: 'block',
            pointerEvents: 'none',
          }}
        />

        {/* Like Overlay */}
        <motion.div style={{
          opacity: likeOpacity, position: 'absolute', top: 36, left: 28,
          border: '4px solid var(--success-green)', color: 'var(--success-green)',
          backgroundColor: 'rgba(255,255,255,0.88)',
          padding: '8px 16px', borderRadius: '10px', fontSize: '1.5rem', fontWeight: 800, transform: 'rotate(-16deg)'
        }}>
          ME GUSTA
        </motion.div>

        {/* Nope Overlay */}
        <motion.div style={{
          opacity: nopeOpacity, position: 'absolute', top: 36, right: 28,
          border: '4px solid var(--urgent-red)', color: 'var(--urgent-red)',
          backgroundColor: 'rgba(255,255,255,0.88)',
          padding: '8px 16px', borderRadius: '10px', fontSize: '1.5rem', fontWeight: 800, transform: 'rotate(16deg)'
        }}>
          PASAR
        </motion.div>

        {/* Bottom Info Gradient */}
        <div style={{
          position: 'absolute', bottom: 0, width: '100%',
          background: 'linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.35) 60%, rgba(0,0,0,0) 100%)',
          padding: '2.25rem 1.35rem 1.4rem', color: 'white'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '12px' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{
                backgroundColor: 'rgba(255, 127, 80, 0.95)', display: 'inline-block',
                padding: '4px 10px', borderRadius: '12px', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px'
              }}>
                {dog.match_percentage}% COMPATIBLE
              </div>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, lineHeight: 1.15 }}>
                {dog.name}
              </h2>
              <p style={{ margin: '4px 0 0', opacity: 0.92, fontSize: '0.92rem' }}>
                {formatDogAge(dog.age_months)} • {dog.breed || 'Mestizo'}
              </p>
            </div>

            <button
              type="button"
              aria-label={`Ver detalles de ${dog.name}`}
              onClick={(e) => { e.stopPropagation(); onInfo(dog); }}
              style={{
                background: 'rgba(255,255,255,0.22)', backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.35)', borderRadius: '50%', width: '42px', height: '42px',
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', cursor: 'pointer', flexShrink: 0
              }}
            >
              <Info size={20} />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
