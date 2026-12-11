import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowGuide(true);
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-2 rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
          compact
            ? 'bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 text-xs'
            : 'bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-sm shadow-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalar App</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-stone-200 text-stone-900">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-emerald-700 shrink-0" />
                <h3 className="text-lg font-bold font-display">Instalar no Dispositivo</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
                aria-label="Fechar guia"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-stone-700 leading-relaxed">
              {isIOS ? (
                <>
                  <p className="font-medium text-stone-900">No iPhone ou iPad (Safari):</p>
                  <ol className="list-decimal pl-5 space-y-1.5">
                    <li>Toque no botão <strong>Compartilhar</strong> na barra inferior do Safari.</li>
                    <li>Role a lista e escolha <strong>Adicionar à Tela de Início</strong>.</li>
                    <li>Confirme tocando em <strong>Adicionar</strong> para abrir como aplicativo.</li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="font-medium text-stone-900">No Android, Windows ou Mac:</p>
                  <ol className="list-decimal pl-5 space-y-1.5">
                    <li>Abra o menu do navegador (ícone de 3 pontinhos ou ícone de tela na barra de endereço).</li>
                    <li>Selecione <strong>Instalar Vila dos Bichinhos</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
                    <li>Se estiver vendo em janela incorporada, abra o link direto do aplicativo para ativar o instalador nativo.</li>
                  </ol>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
};
