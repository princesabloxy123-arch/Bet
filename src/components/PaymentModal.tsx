import React, { useState } from 'react';
import { CreditCard, CheckCircle2, Clock, X, ShieldCheck, Copy, MessageCircle } from 'lucide-react';
import {
  ADMIN_EMAIL,
  ADMIN_PIX_CPF,
  ADMIN_WHATSAPP,
  ADMIN_WHATSAPP_DISPLAY,
  PAYMENT_PLANS,
  PaymentMethod,
  PaymentRequest,
  PlanType,
  UserProfile,
} from '../types/game';

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  userRequests: PaymentRequest[];
  initialPlan?: PlanType;
  onSubmitPayment: (data: {
    planType: PlanType;
    paymentMethod: PaymentMethod;
    payerName: string;
    receiptNote: string;
  }) => Promise<void>;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  open,
  onClose,
  user,
  userRequests,
  initialPlan = 'advanced_tools',
  onSubmitPayment,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanType>(initialPlan);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [payerName, setPayerName] = useState(user.displayName);
  const [receiptNote, setReceiptNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedOk, setSubmittedOk] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);
  const [copiedZap, setCopiedZap] = useState(false);

  React.useEffect(() => {
    if (open) {
      setSelectedPlan(initialPlan);
      setSubmittedOk(false);
    }
  }, [open, initialPlan]);

  if (!open) return null;

  const activePlan = PAYMENT_PLANS.find((p) => p.id === selectedPlan) || PAYMENT_PLANS[0];
  const whatsappText = encodeURIComponent(
    `Olá! Acabei de enviar o pagamento do plano "${activePlan.title}" (R$ ${activePlan.price.toFixed(2).replace('.', ',')}) na Vila dos Bichinhos da Eliza. Meu login é: ${user.email}`
  );
  const whatsappUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${whatsappText}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payerName.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSubmitPayment({
        planType: selectedPlan,
        paymentMethod,
        payerName: payerName.trim().slice(0, 60),
        receiptNote: receiptNote.trim().slice(0, 200),
      });
      setSubmittedOk(true);
      setReceiptNote('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-stone-200 shadow-2xl p-6 text-stone-900 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-6 h-6 text-emerald-700 shrink-0" />
            <div>
              <h2 className="text-xl font-bold font-display">Pagamento e Liberação no Perfil</h2>
              <p className="text-xs text-stone-600">
                Login conectado: <strong>{user.email}</strong> — após o pagamento, o administrador libera no seu login.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmittedOk(false);
              onClose();
            }}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PAYMENT_PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            const alreadyActive =
              (plan.id === 'advanced_tools' && user.advancedToolsUnlocked) ||
              (plan.id === 'map_expansion' && user.mapExpansionUnlocked) ||
              (plan.id === 'full_bundle' && user.advancedToolsUnlocked && user.mapExpansionUnlocked);

            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => {
                  setSelectedPlan(plan.id);
                  setSubmittedOk(false);
                }}
                className={`text-left rounded-xl border p-4 transition-colors cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-50 ring-1 ring-emerald-700'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <div>
                  <h3 className="text-sm font-bold text-stone-900">{plan.title}</h3>
                  <p className="mt-1 text-xl font-extrabold font-num text-emerald-800">
                    R$ {plan.price.toFixed(2).replace('.', ',')}
                  </p>
                  <p className="mt-1 text-xs text-stone-600">{plan.summary}</p>
                  <ul className="mt-3 space-y-1 text-xs text-stone-700">
                    {plan.features.map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                </div>
                {alreadyActive && (
                  <p className="mt-3 text-xs font-bold text-emerald-700">Já liberado no seu login</p>
                )}
              </button>
            );
          })}
        </div>

        {/* Checkout Form */}
        <form onSubmit={handleSubmit} className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-stone-900">
                Enviar pagamento para o Administrador ({ADMIN_EMAIL})
              </p>
              <p className="text-xs text-stone-600">
                Item selecionado: <strong>{activePlan.title}</strong> · Valor:{' '}
                <strong className="font-num">R$ {activePlan.price.toFixed(2).replace('.', ',')}</strong>
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-semibold">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Liberação vinculada ao seu login</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Forma de pagamento</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                <option value="pix">Pix Instantâneo</option>
                <option value="cartao">Cartão de Crédito</option>
                <option value="comprovante">Comprovante / Código</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Nome do pagador (responsável)</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={payerName}
                onChange={(e) => setPayerName(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Código / Observação do Pix</label>
              <input
                type="text"
                maxLength={200}
                value={receiptNote}
                onChange={(e) => setReceiptNote(e.target.value)}
                placeholder="Ex: Pix enviado às 14h20"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="rounded-lg bg-white border border-stone-200 p-3.5 text-xs text-stone-700 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>Chave Pix do Administrador (CPF):</strong>{' '}
                <span className="font-num font-bold text-stone-900">{ADMIN_PIX_CPF}</span>
                <span className="text-stone-400 mx-1.5">·</span>
                <span>E-mail: {ADMIN_EMAIL}</span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(ADMIN_PIX_CPF);
                    setCopiedPix(true);
                    setTimeout(() => setCopiedPix(false), 2500);
                  } catch {
                    // Clipboard fallback ignored
                  }
                }}
                className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-stone-50 hover:bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-800 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedPix ? 'CPF Copiado!' : 'Copiar Pix (CPF)'}</span>
              </button>
            </div>
            <p className="text-stone-600">
              Faça o Pix de <strong className="font-num">R$ {activePlan.price.toFixed(2).replace('.', ',')}</strong> para o CPF acima e confirme abaixo. Seu pedido aparece imediatamente no Painel Administrativo para liberação no login <strong>{user.email}</strong>.
            </p>

            {/* WhatsApp Contact Block */}
            <div className="pt-2 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-emerald-900">
                <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>WhatsApp do Administrador:</strong>{' '}
                  <span className="font-num font-bold">{ADMIN_WHATSAPP_DISPLAY}</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText('96981153517');
                      setCopiedZap(true);
                      setTimeout(() => setCopiedZap(false), 2500);
                    } catch {
                      // Clipboard fallback ignored
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-stone-50 hover:bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-800 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedZap ? 'WhatsApp Copiado!' : 'Copiar WhatsApp'}</span>
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 px-3 py-1 text-[11px] font-bold text-white"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Enviar Comprovante no WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          {submittedOk && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-100 border border-emerald-300 p-3 text-xs font-semibold text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Solicitação enviada! Se quiser agilizar, envie o comprovante no WhatsApp{' '}
                  <strong className="font-num">{ADMIN_WHATSAPP_DISPLAY}</strong>.
                </span>
              </div>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-emerald-700 hover:bg-emerald-800 px-2.5 py-1 text-[11px] font-bold text-white"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Chamar no WhatsApp</span>
              </a>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 cursor-pointer"
            >
              Voltar ao Jogo
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white px-5 py-2 text-xs font-bold cursor-pointer"
            >
              {submitting ? 'Enviando...' : 'Confirmar Pagamento para Liberação'}
            </button>
          </div>
        </form>

        {/* User Payment History */}
        {userRequests.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-stone-700">Suas solicitações neste login</h3>
            <div className="space-y-1.5">
              {userRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-bold">{req.planLabel}</span>
                    <span className="text-stone-400 mx-1.5">·</span>
                    <span className="font-num">R$ {req.amountBrl.toFixed(2).replace('.', ',')}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-semibold">
                    {req.status === 'pending' && (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <Clock className="w-3.5 h-3.5" /> Aguardando Administrador
                      </span>
                    )}
                    {req.status === 'approved' && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Liberado no perfil
                      </span>
                    )}
                    {req.status === 'rejected' && (
                      <span className="text-red-700">Recusado {req.adminNote ? `(${req.adminNote})` : ''}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
