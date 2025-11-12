'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function HomePage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      validateAndSetFile(droppedFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      validateAndSetFile(selectedFile);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    const ext = selectedFile.name.toLowerCase();
    if (!ext.endsWith('.xlsx') && !ext.endsWith('.csv')) {
      setError('Apenas arquivos .xlsx ou .csv são permitidos');
      return;
    }
    
    if (selectedFile.size > 50 * 1024 * 1024) {
      setError('Arquivo muito grande. Máximo: 50MB');
      return;
    }
    
    setError('');
    setFile(selectedFile);
  };

  const handleNext = async () => {
    if (!file) return;

    try {
      // Salvar informações no sessionStorage
      sessionStorage.setItem('uploadedFileName', file.name);
      
      // Preparar FormData
      const formData = new FormData();
      formData.append('arquivo', file);

      // Ir para página de loading
      router.push('/loading');

      // Fazer upload em background
      const response = await fetch(`${API_URL}/api/processar`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.erro || 'Erro ao processar arquivo');
      }

      // Salvar resultado
      sessionStorage.setItem('processResult', JSON.stringify(data));
      
    } catch (err: any) {
      console.error('Erro no upload:', err);
      sessionStorage.setItem('processError', err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#071022] to-[#0b1330]">
      <div className="bg-white/[0.03] border border-white/5 rounded-[18px] shadow-[0_10px_30px_rgba(0,0,0,0.4)] p-10 text-center w-[380px]">
        <h1 className="mb-2.5 text-xl text-[#e6eef6]">Enviar planilha</h1>
        <p className="text-[#98a0ab] text-sm">Selecione seu arquivo .xlsx ou .csv</p>

        <div
          className={`mt-5 p-10 border-2 border-dashed rounded-xl transition-all duration-300 ${
            isDragging ? 'border-[#22c1c3] -translate-y-1' : 'border-white/10'
          } hover:border-[#22c1c3] hover:-translate-y-1`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <p className="text-[#e6eef6] text-sm">
            Arraste aqui ou{' '}
            <label htmlFor="fileInput" className="text-[#22c1c3] cursor-pointer font-semibold">
              clique para selecionar
            </label>
          </p>
          <input
            id="fileInput"
            type="file"
            accept=".xlsx,.csv"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {error && (
          <div className="mt-4 text-sm text-red-400 animate-[fadein_0.3s_ease]">
            ⚠️ {error}
          </div>
        )}

        {file && !error && (
          <div className="mt-4 text-sm text-[#22c1c3] flex justify-center items-center gap-1.5 animate-[fadein_0.3s_ease]">
            <svg
              className="w-4 h-4 animate-[pop_0.3s_ease]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
            <span>{file.name}</span>
          </div>
        )}

        {file && !error && (
          <button
            onClick={handleNext}
            className="mt-6 bg-gradient-to-r from-[#22c1c3] to-[#6a7be3] border-none text-[#052027] px-4 py-2.5 rounded-[10px] font-semibold cursor-pointer transition-all duration-300 hover:scale-105 animate-[fadein_0.4s_ease]"
          >
            Iniciar processamento
          </button>
        )}
      </div>

      <style jsx>{`
        @keyframes fadein {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes pop {
          from {
            transform: scale(0);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}