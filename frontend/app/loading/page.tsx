'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoadingPage() {
  const router = useRouter();
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Analisando arquivo...');

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        const increment = Math.random() * 10;
        const newProgress = Math.min(prev + increment, 100);

        if (newProgress < 30) {
          setStatusText('Pré-processando...');
        } else if (newProgress < 70) {
          setStatusText('Executando algoritmo...');
        } else if (newProgress < 95) {
          setStatusText('Finalizando...');
        } else {
          setStatusText('Quase pronto!');
        }

        if (newProgress >= 100) {
          clearInterval(timer);
          setTimeout(() => {
            router.push('/done');
          }, 600);
        }

        return newProgress;
      });
    }, 300);

    return () => clearInterval(timer);
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#071022] to-[#0b1330]">
      <div className="bg-white/[0.03] border border-white/5 rounded-[18px] shadow-[0_10px_30px_rgba(0,0,0,0.4)] p-10 text-center w-[380px]">
        <h1 className="mb-2.5 text-xl text-[#e6eef6]">Processando...</h1>
        <p className="text-[#98a0ab] text-sm">{statusText}</p>

        <div className="mt-6 h-[18px] bg-white/10 rounded-xl overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#22c1c3] to-[#6a7be3] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="mt-2 text-[#e6eef6] text-sm">{Math.round(progress)}%</p>
      </div>
    </div>
  );
}