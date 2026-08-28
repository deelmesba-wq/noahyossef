'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

export default function SecretLoginTrigger({ children }: { children?: React.ReactNode }) {
  const router = useRouter();
  const [clickCount, setClickCount] = useState(0);
  const [showSecretModal, setShowSecretModal] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const longPressRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Keyboard Shortcut: Ctrl + Shift + L
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key.toLowerCase() === 'l' || e.code === 'KeyL')) {
        e.preventDefault();
        router.push('/login');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router]);

  // 2. Multi-click Gesture on Logo (5 quick clicks)
  const handleSecretClick = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    
    const newCount = clickCount + 1;
    if (newCount >= 5) {
      setClickCount(0);
      router.push('/login');
    } else {
      setClickCount(newCount);
      // Reset clicks if no click in 1.5 seconds
      timerRef.current = setTimeout(() => {
        setClickCount(0);
      }, 1500);
    }
  };

  // 3. Long Press Gesture for Mobile (3 seconds hold)
  const handleTouchStart = () => {
    longPressRef.current = setTimeout(() => {
      router.push('/login');
    }, 2500);
  };

  const handleTouchEnd = () => {
    if (longPressRef.current) clearTimeout(longPressRef.current);
  };

  return (
    <div
      onClick={handleSecretClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{ cursor: 'pointer', userSelect: 'none', display: 'inline-flex', alignItems: 'center' }}
      title="نوح"
    >
      {children || <span>🌊 نوح</span>}
    </div>
  );
}
