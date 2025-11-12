'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function DonePage() {
  const router = useRouter();
  const [fileName, setFileName] = useState('planilha.xlsx');

  useEffect(() => {
    const name = sessionStorage.getItem('uploadedFileName');
    if (name) {
      setFileName(name);
    }
  }, []);

  const handleDownload = () => {
    const csv = 'ID,Nome,Valor,Status\n1,Exemplo A,12.5,OK\n2,Exemplo B,9.8,OK\n3,Exemplo C,0.0,Erro';
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'resultado.xlsx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleNewTable = () => {
    sessionStorage.removeItem('uploadedFileName');
    router.push('/');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#071022] to-[#0b1330]">
      <div className="bg-white/[0.03] border border-white/5 rounded-[18px] shadow-[0_10px_30px_rgba(0,0,0,0.4)] p-10 text-center w-[440px] animate-[fadeIn_0.5s_ease]">
        <div className="w-[90px] h-[90px] rounded-full bg-gradient-to-b from-[#28c76f] to-[#6be1a8] flex items-center justify-center mx-auto my-5 shadow-[0_12px_30px_rgba(40,199,111,0.2)] animate-[pulse_0.8s_ease]">
          <svg
            className="w-12 h-12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#052027"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>

        <h1 className="text-[22px] mb-2.5 text-[#e6eef6]">Processamento Concluído!</h1>
        <p className="text-[#98a0ab] text-sm">
          Seu arquivo <span className="text-[#22c1c3]">{fileName}</span> foi processado com sucesso.
        </p>

        <div className="mt-6 flex justify-center gap-2.5">
          <button
            onClick={handleDownload}
            className="bg-gradient-to-r from-[#22c1c3] to-[#6a7be3] border-none text-[#052027] px-[18px] py-2.5 rounded-[10px] font-semibold cursor-pointer transition-all duration-200 min-w-[150px] hover:scale-105 hover:opacity-90"
          >
            Baixar resultado
          </button>
          <button
            onClick={handleNewTable}
            className="bg-white/10 text-[#e6eef6] border border-white/[0.08] px-[18px] py-2.5 rounded-[10px] font-semibold cursor-pointer transition-all duration-200 min-w-[150px] hover:scale-105 hover:bg-white/15"
          >
            Nova tabela
          </button>
        </div>

        <h3 className="mt-[30px] text-[#22c1c3] mb-3">Prévia dos dados:</h3>
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr>
              <th className="text-[#22c1c3] text-left p-2 border-b border-white/[0.08]">ID</th>
              <th className="text-[#22c1c3] text-left p-2 border-b border-white/[0.08]">Nome</th>
              <th className="text-[#22c1c3] text-left p-2 border-b border-white/[0.08]">Valor</th>
              <th className="text-[#22c1c3] text-left p-2 border-b border-white/[0.08]">Status</th>
            </tr>
          </thead>
          <tbody className="text-[#e6eef6]">
            <tr>
              <td className="p-2 border-b border-white/[0.08]">1</td>
              <td className="p-2 border-b border-white/[0.08]">Exemplo A</td>
              <td className="p-2 border-b border-white/[0.08]">12.5</td>
              <td className="p-2 border-b border-white/[0.08]">OK</td>
            </tr>
            <tr>
              <td className="p-2 border-b border-white/[0.08]">2</td>
              <td className="p-2 border-b border-white/[0.08]">Exemplo B</td>
              <td className="p-2 border-b border-white/[0.08]">9.8</td>
              <td className="p-2 border-b border-white/[0.08]">OK</td>
            </tr>
            <tr>
              <td className="p-2 border-b border-white/[0.08]">3</td>
              <td className="p-2 border-b border-white/[0.08]">Exemplo C</td>
              <td className="p-2 border-b border-white/[0.08]">0.0</td>
              <td className="p-2 border-b border-white/[0.08]">Erro</td>
            </tr>
          </tbody>
        </table>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes pulse {
          0% {
            transform: scale(0.8);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}