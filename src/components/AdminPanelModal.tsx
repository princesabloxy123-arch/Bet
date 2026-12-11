import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Shield,
  Check,
  X,
  Search,
  Wrench,
  Map as MapIcon,
  RefreshCw,
  Lock,
  KeyRound,
} from 'lucide-react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { PaymentRequest, UserProfile } from '../types/game';

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  onApprovePayment: (req: PaymentRequest) => Promise<void>;
  onRejectPayment: (req: PaymentRequest, reason: string) => Promise<void>;
  onToggleUserAccess: (
    targetUser: UserProfile,
    field: 'advancedToolsUnlocked' | 'mapExpansionUnlocked',
    nextValue: boolean
  ) => Promise<void>;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  onClose,
  onApprovePayment,
  onRejectPayment,
  onToggleUserAccess,
}) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Server-verified in-memory admin session gate
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [gateMode, setGateMode] = useState<'loading' | 'claim' | 'verify' | 'unlocked'>('loading');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const usersSnap = await getDocs(query(collection(db, 'users'), limit(100)));
      const loadedUsers: UserProfile[] = [];
      usersSnap.forEach((d) => loadedUsers.push(d.data() as UserProfile));
      setUsers(loadedUsers);

      const reqSnap = await getDocs(
        query(collection(db, 'payment_requests'), orderBy('createdAt', 'desc'), limit(100))
      );
      const loadedReqs: PaymentRequest[] = [];
      reqSnap.forEach((d) => loadedReqs.push(d.data() as PaymentRequest));
      setRequests(loadedReqs);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_panel');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setAuthError(null);
    let cancelled = false;

    const checkGate = async () => {
      setGateMode('loading');
      try {
        if (adminToken) {
          const sessRes = await fetch('/api/admin/session', {
            headers: { Authorization: `Bearer ${adminToken}` },
          });
          if (!cancelled && sessRes.ok) {
            setGateMode('unlocked');
            void loadAdminData();
            return;
          }
          if (!cancelled) setAdminToken(null);
        }

        const statusRes = await fetch('/api/admin/status');
        const statusData = (await statusRes.json()) as { mode?: 'claim' | 'verify' };
        if (!cancelled) {
          setGateMode(statusData.mode === 'claim' ? 'claim' : 'verify');
        }
      } catch {
        if (!cancelled) {
          setGateMode('verify');
          setAuthError('Não foi possível conectar ao servidor de verificação.');
        }
      }
    };

    void checkGate();
    return () => {
      cancelled = true;
    };
  }, [open, adminToken]);

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const trimmed = passwordInput.trim();
    if (trimmed.length < 6) {
      setAuthError('Digite uma senha com pelo menos 6 caracteres.');
      return;
    }

    if (gateMode === 'claim' && trimmed !== confirmPasswordInput.trim()) {
      setAuthError('As duas senhas digitadas não conferem.');
      return;
    }

    setAuthBusy(true);
    try {
      const endpoint = gateMode === 'claim' ? '/api/admin/bootstrap' : '/api/admin/verify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: trimmed }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Falha na validação da senha.');
        return;
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
      setAdminToken(data.token);
      setGateMode('unlocked');
    } catch {
      setAuthError('Erro de conexão ao verificar a senha administrativa.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLockPanel = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setGateMode('verify');
  };

  if (!open) return null;

  if (gateMode !== 'unlocked') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
        <div className="w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-2xl p-6 text-stone-900 space-y-5">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-emerald-700" />
              <h2 className="text-lg font-bold font-display">
                {gateMode === 'claim' ? 'Definir Senha do Painel Admin' : 'Senha do Painel Administrativo'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar</span>
            </button>
          </div>

          {gateMode === 'loading' ? (
            <p className="text-xs text-stone-600 py-4 text-center">Verificando acesso administrativo...</p>
          ) : (
            <form onSubmit={handleUnlockSubmit} className="space-y-4">
              <p className="text-xs text-stone-600 leading-relaxed">
                {gateMode === 'claim'
                  ? 'Defina agora a senha que protegerá o Painel Administrativo (você também pode configurar ADMIN_PANEL_PASSWORD nas Configurações → Secrets).'
                  : 'Digite a senha do Painel Administrativo para liberar pagamentos e gerenciar logins.'}
              </p>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-stone-700">Senha do Painel</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Digite a senha administrativa"
                    required
                    minLength={6}
                    autoFocus
                    className="w-full rounded-xl border border-stone-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {gateMode === 'claim' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-700">Confirmar Senha</label>
                  <input
                    type="password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Repita a senha escolhida"
                    required
                    minLength={6}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              )}

              {authError && (
                <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-stone-900 hover:bg-stone-800 text-white py-2.5 text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {authBusy
                  ? 'Validando...'
                  : gateMode === 'claim'
                  ? 'Salvar Senha e Entrar'
                  : 'Desbloquear Painel Admin'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return u.email.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q);
  });

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const advCount = users.filter((u) => u.advancedToolsUnlocked).length;
  const mapCount = users.filter((u) => u.mapExpansionUnlocked).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-stone-200 shadow-2xl p-6 text-stone-900 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-emerald-700 shrink-0" />
            <div>
              <h2 className="text-xl font-bold font-display">Painel de Controle Administrativo</h2>
              <p className="text-xs text-stone-600">
                Aprove pagamentos e libere o Modo Avançado e a Expansão do Mapa por login de cada criança.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleLockPanel()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Bloquear</span>
            </button>
            <button
              type="button"
              onClick={() => void loadAdminData()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
            <p className="text-xs text-stone-500">Contas de Crianças</p>
            <p className="mt-1 text-2xl font-extrabold font-num text-stone-900">{users.length}</p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
            <p className="text-xs text-stone-500">Pagamentos Pendentes</p>
            <p className="mt-1 text-2xl font-extrabold font-num text-amber-700">{pendingCount}</p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
            <p className="text-xs text-stone-500">Modo Avançado Ativo</p>
            <p className="mt-1 text-2xl font-extrabold font-num text-emerald-700">{advCount}</p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
            <p className="text-xs text-stone-500">Mapas Pós-Nível 3</p>
            <p className="mt-1 text-2xl font-extrabold font-num text-emerald-700">{mapCount}</p>
          </div>
        </div>

        {/* Pending & Recent Payment Requests */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-stone-900">Pagamentos Enviados para Liberação</h3>
          {requests.length === 0 ? (
            <p className="rounded-xl border border-stone-200 p-4 text-xs text-stone-500">
              Nenhuma solicitação de pagamento registrada até o momento.
            </p>
          ) : (
            <div className="space-y-2">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl border border-stone-200 p-4 bg-white"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2 font-bold text-stone-900">
                      <span>{req.userName}</span>
                      <span className="text-stone-400">·</span>
                      <span className="text-emerald-800">{req.userEmail}</span>
                      <span className="text-stone-400">·</span>
                      <span className="font-num">R$ {req.amountBrl.toFixed(2).replace('.', ',')}</span>
                    </div>
                    <p className="text-stone-600">
                      Plano: <strong>{req.planLabel}</strong> · Pagador: {req.payerName} ({req.paymentMethod.toUpperCase()})
                      {req.receiptNote ? ` · Nota: "${req.receiptNote}"` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {req.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={async () => {
                            setBusyId(req.id);
                            try {
                              await onApprovePayment(req);
                              await loadAdminData();
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Aprovar e Liberar Login</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={async () => {
                            setBusyId(req.id);
                            try {
                              await onRejectPayment(req, 'Comprovante não confirmado');
                              await loadAdminData();
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 px-3 py-2 text-xs font-semibold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Recusar</span>
                        </button>
                      </>
                    ) : (
                      <span
                        className={`text-xs font-bold ${
                          req.status === 'approved' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {req.status === 'approved' ? 'Aprovado e Liberado' : 'Recusado'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Direct Per-Child Login Controls */}
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-stone-900">
              Controle Direto por E-mail / Login da Criança
            </h3>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por e-mail ou nome..."
                className="w-full rounded-lg border border-stone-300 pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-stone-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Criança / E-mail</th>
                  <th className="py-3 px-4 font-semibold">Nível / Moedas</th>
                  <th className="py-3 px-4 font-semibold">Modo Avançado</th>
                  <th className="py-3 px-4 font-semibold">Mapa Pós-Nível 3</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {filteredUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-stone-50/60">
                    <td className="py-3 px-4">
                      <div className="font-bold text-stone-900">{u.displayName}</div>
                      <div className="text-stone-500">{u.email}</div>
                    </td>
                    <td className="py-3 px-4 font-num">
                      Nível {u.level} · {u.coins} moedas
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        disabled={busyId === `${u.uid}-adv`}
                        onClick={async () => {
                          setBusyId(`${u.uid}-adv`);
                          try {
                            await onToggleUserAccess(u, 'advancedToolsUnlocked', !u.advancedToolsUnlocked);
                            await loadAdminData();
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold cursor-pointer transition-colors ${
                          u.advancedToolsUnlocked
                            ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                            : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>{u.advancedToolsUnlocked ? 'Liberado (Bloquear)' : 'Bloqueado (Liberar)'}</span>
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        disabled={busyId === `${u.uid}-map`}
                        onClick={async () => {
                          setBusyId(`${u.uid}-map`);
                          try {
                            await onToggleUserAccess(u, 'mapExpansionUnlocked', !u.mapExpansionUnlocked);
                            await loadAdminData();
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold cursor-pointer transition-colors ${
                          u.mapExpansionUnlocked
                            ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                            : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                        }`}
                      >
                        <MapIcon className="w-3.5 h-3.5" />
                        <span>{u.mapExpansionUnlocked ? 'Liberado (Bloquear)' : 'Bloqueado (Liberar)'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
