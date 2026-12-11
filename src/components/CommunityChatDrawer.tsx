import React, { useState } from 'react';
import { ArrowLeft, Send, Users, MessageCircle } from 'lucide-react';
import { AVATAR_MODELS, CommunityMessage, VillagePresence, ZONES } from '../types/game';

interface CommunityChatDrawerProps {
  open: boolean;
  onClose: () => void;
  messages: CommunityMessage[];
  players: VillagePresence[];
  currentUid: string;
  onSendMessage: (text: string) => Promise<void>;
}

const QUICK_PHRASES = [
  'Oi pessoal da vila!',
  'Olha meu bichinho crescendo!',
  'Vamos passear na praça!',
  'Alguém quer brincar na fazenda?',
];

export const CommunityChatDrawer: React.FC<CommunityChatDrawerProps> = ({
  open,
  onClose,
  messages,
  players,
  currentUid,
  onSendMessage,
}) => {
  const [tab, setTab] = useState<'chat' | 'players'>('chat');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  if (!open) return null;

  const handleSend = async (msgText: string) => {
    const clean = msgText.trim();
    if (!clean || sending) return;
    setSending(true);
    try {
      await onSendMessage(clean.slice(0, 200));
      setText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <aside className="pointer-events-auto fixed right-4 top-20 bottom-36 z-30 w-80 sm:w-96 rounded-2xl bg-white/95 border border-stone-200 shadow-2xl flex flex-col overflow-hidden text-stone-900">
      <div className="flex items-center justify-between px-4 py-3 border-b border-stone-200">
        <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
              tab === 'chat' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Conversa</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('players')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
              tab === 'players' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span className="font-num">Pessoas ({players.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
          aria-label="Voltar ao jogo"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Voltar</span>
        </button>
      </div>

      {tab === 'chat' ? (
        <>
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-stone-50/70">
            {messages.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-8">
                Nenhuma mensagem ainda. Diga oi para a comunidade!
              </p>
            ) : (
              [...messages].reverse().map((m) => {
                const mine = m.senderUid === currentUid;
                const zoneName = ZONES.find((z) => z.id === m.zone)?.label || 'Vila';
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl p-2.5 text-xs ${
                      mine ? 'bg-emerald-700 text-white ml-6' : 'bg-white border border-stone-200 mr-6'
                    }`}
                  >
                    <div className={`flex items-center justify-between gap-2 text-[11px] mb-1 ${mine ? 'text-emerald-100' : 'text-stone-500'}`}>
                      <span className="font-bold truncate">{m.senderName}</span>
                      <span className="truncate">{zoneName}</span>
                    </div>
                    <p className="leading-snug break-words">{m.text}</p>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Kid-Safe Reactions */}
          <div className="px-3 py-2 border-t border-stone-200 bg-white flex gap-1.5 overflow-x-auto">
            {QUICK_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => void handleSend(phrase)}
                className="shrink-0 rounded-lg border border-stone-200 bg-stone-50 hover:bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-stone-700 cursor-pointer"
              >
                {phrase}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend(text);
            }}
            className="p-3 border-t border-stone-200 bg-white flex items-center gap-2"
          >
            <input
              type="text"
              maxLength={200}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Converse com a comunidade..."
              className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white p-2 cursor-pointer"
              aria-label="Enviar mensagem"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      ) : (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
          {players.map((p) => {
            const model = AVATAR_MODELS.find((a) => a.id === p.avatarModel);
            const zoneLabel = ZONES.find((z) => z.id === p.zone)?.label || 'Vila';
            return (
              <div
                key={p.uid}
                className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 p-2.5 bg-white"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-7 h-7 rounded-full shrink-0 border border-black/15"
                    style={{ backgroundColor: model?.shirtColor || '#15803d' }}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-900 truncate">
                      {p.displayName} {p.uid === currentUid ? '(Você)' : ''}
                    </p>
                    <p className="text-[11px] text-stone-500 truncate">
                      {model?.label} · Pet: {p.petName}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 text-[11px] text-stone-600">
                  <div className="font-bold font-num">Nv. {p.level}</div>
                  <div className="text-stone-400">{zoneLabel}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
};
