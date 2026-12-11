import React, { useState } from 'react';
import { Mail, Lock, LogIn, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { GAME_IMAGES } from '../types/game';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from '../lib/firebase';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleAuthScreenProps {
  verificationPendingEmail: string | null;
  onRefreshVerification: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const TitleAuthScreen: React.FC<TitleAuthScreenProps> = ({
  verificationPendingEmail,
  onRefreshVerification,
  onSignOut,
}) => {
  const [imgError, setImgError] = useState(false);
  const [mode, setMode] = useState<'google' | 'email_login' | 'email_register'>('google');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Janela de login fechada antes de concluir.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('O navegador bloqueou a janela do Google. Permita pop-ups para este site ou abra o app em uma nova aba.');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg('Domínio aguardando autorização no Firebase Authentication. Abra pela URL principal do app.');
      } else {
        setErrorMsg('Não foi possível entrar com o Google agora. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || password.length < 6) {
      setErrorMsg('Informe um e-mail válido e senha com pelo menos 6 caracteres.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'email_register') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(cred.user);
        setInfoMsg('Conta criada! Enviamos um link de confirmação para o seu e-mail.');
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'O login por E-mail e Senha ainda precisa ser ativado no Firebase Console (Authentication → Sign-in method → E-mail/senha). Use "Entrar com E-mail Google" para entrar imediatamente.'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setErrorMsg('E-mail ou senha incorretos.');
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg('Este e-mail já está cadastrado. Use "Já tenho conta".');
      } else {
        setErrorMsg('Erro ao autenticar com e-mail. Tente novamente ou entre com Google.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-emerald-950 flex flex-col justify-between">
      {/* Illustrated Backdrop */}
      {!imgError ? (
        <img
          src={GAME_IMAGES.backdrop}
          alt="Panorama ilustrado da Vila dos Bichinhos com fazenda e praça"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-800 via-emerald-700 to-amber-700" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-stone-950/80 via-stone-950/45 to-stone-950/65" />

      {/* Top right PWA Installer */}
      <div className="relative z-10 flex items-center justify-end p-5">
        <PWAInstallButton />
      </div>

      {/* Center Stage: Title Lockup + Email Login Card */}
      <main className="relative z-10 mx-auto w-full max-w-6xl px-6 py-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Calm Space: Bespoke SVG Title Lockup */}
        <div className="lg:col-span-7 text-white space-y-5">
          <svg
            viewBox="0 0 540 124"
            className="w-full max-w-lg h-auto drop-shadow-md"
            aria-label="Vila dos Bichinhos da Eliza"
          >
            <g transform="translate(8, 12)">
              <circle cx="44" cy="48" r="38" fill="#fef3c7" stroke="#b45309" strokeWidth="4" />
              <ellipse cx="32" cy="34" rx="7" ry="10" fill="#b45309" />
              <ellipse cx="56" cy="34" rx="7" ry="10" fill="#b45309" />
              <ellipse cx="22" cy="48" rx="6" ry="8" fill="#b45309" />
              <ellipse cx="66" cy="48" rx="6" ry="8" fill="#b45309" />
              <ellipse cx="44" cy="56" rx="14" ry="11" fill="#b45309" />
              <text
                x="100"
                y="46"
                fill="#fefce8"
                fontFamily="Outfit, sans-serif"
                fontWeight="800"
                fontSize="36"
                letterSpacing="-0.5"
              >
                Vila dos Bichinhos da Eliza
              </text>
              <text
                x="102"
                y="74"
                fill="#fde68a"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="600"
                fontSize="15"
              >
                Mundo 3D · Fazenda · Cidade · Comunidade Viva
              </text>
            </g>
          </svg>

          <p className="max-w-lg text-base sm:text-lg text-stone-100 leading-relaxed">
            Entre com seu e-mail para adotar seu bichinho de estimação, caminhar pela fazenda e pela praça com seus amigos, completar desafios e acompanhar seu crescimento.
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-amber-200/95">
            <span>4 espécies de bichinhos</span>
            <span aria-hidden="true">·</span>
            <span>6 modelos de personagens</span>
            <span aria-hidden="true">·</span>
            <span>Ferramentas e mapas expansíveis</span>
          </div>
        </div>

        {/* Right Card: Child Email Login */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-white/95 p-6 sm:p-7 shadow-2xl border border-stone-200 text-stone-900">
            {verificationPendingEmail ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 text-amber-700">
                  <Mail className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl font-bold font-display">Confirme seu E-mail</h2>
                </div>
                <p className="text-sm text-stone-700 leading-relaxed">
                  Enviamos um link de verificação para <strong>{verificationPendingEmail}</strong>. Clique no link no seu e-mail e depois toque abaixo para entrar no jogo.
                </p>
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={onRefreshVerification}
                    className="w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-4 text-sm font-semibold cursor-pointer"
                  >
                    Já confirmei meu e-mail, entrar
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="w-full rounded-lg border border-stone-300 hover:bg-stone-50 text-stone-700 py-2 px-4 text-sm font-medium cursor-pointer"
                  >
                    Trocar de conta
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-bold font-display text-stone-900">Entrar na Vila</h2>
                <p className="mt-1 text-sm text-stone-600">
                  Use o e-mail da criança ou responsável para salvar seu bichinho.
                </p>

                <div className="mt-5 grid grid-cols-3 gap-1 rounded-lg bg-stone-100 p-1">
                  <button
                    type="button"
                    onClick={() => { setMode('google'); setErrorMsg(null); }}
                    className={`rounded-md py-1.5 px-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'google' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    E-mail Google
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMode('email_login'); setErrorMsg(null); }}
                    className={`rounded-md py-1.5 px-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'email_login' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    E-mail e Senha
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMode('email_register'); setErrorMsg(null); }}
                    className={`rounded-md py-1.5 px-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'email_register' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Criar Conta
                  </button>
                </div>

                {errorMsg && (
                  <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {infoMsg && (
                  <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{infoMsg}</span>
                  </div>
                )}

                {mode === 'google' ? (
                  <div className="mt-5 space-y-3">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleGoogleSignIn}
                      className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white py-3.5 px-5 text-sm font-bold shadow-sm transition-colors cursor-pointer"
                    >
                      <LogIn className="w-4 h-4 shrink-0" />
                      <span>{loading ? 'Conectando...' : 'Entrar com E-mail Google'}</span>
                    </button>
                    <p className="text-xs text-stone-500 text-center">
                      Acesso imediato e verificado com seu e-mail Google.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1" htmlFor="auth-email">
                        E-mail da criança ou responsável
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="auth-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="crianca@exemplo.com"
                          className="w-full rounded-lg border border-stone-300 bg-white pl-9 pr-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1" htmlFor="auth-pass">
                        Senha (mínimo 6 caracteres)
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="auth-pass"
                          type="password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••"
                          className="w-full rounded-lg border border-stone-300 bg-white pl-9 pr-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white py-3 px-4 text-sm font-bold transition-colors cursor-pointer"
                    >
                      {mode === 'email_register' ? (
                        <>
                          <UserPlus className="w-4 h-4 shrink-0" />
                          <span>{loading ? 'Criando...' : 'Cadastrar com E-mail'}</span>
                        </>
                      ) : (
                        <>
                          <LogIn className="w-4 h-4 shrink-0" />
                          <span>{loading ? 'Entrando...' : 'Entrar com E-mail'}</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Single flat control-hint line */}
      <div className="relative z-10 pb-4 px-6 text-center text-xs text-stone-200/90">
        WASD ou clique para caminhar · Ferramentas para cuidar do bichinho · Chat para conversar na vila
      </div>
    </div>
  );
};
