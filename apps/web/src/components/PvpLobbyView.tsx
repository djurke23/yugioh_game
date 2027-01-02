import { useMemo, useState } from 'react';
import {
  CHARACTER_LIST,
  FORMAT_CONFIGS,
  getCharacter,
  getCharacterDeckForFormat,
  validateDeck,
  type CharacterId,
  type FormatId,
  type MatchType,
  type SkillId,
} from '@yugioh/shared';
import {
  CheckCircle2,
  Copy,
  LogOut,
  Play,
  Radio,
  Send,
  Server,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useDeckStore } from '../stores/deckStore';
import { useMultiplayerStore } from '../stores/multiplayerStore';
import {
  getCharacterLevel,
  getRankInfo,
  useProgressionStore,
} from '../stores/progressionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { playSfx } from '../utils/soundFx';
import {
  YgoCupTrophyIcon,
  YgoDuelBladeIcon,
  YgoPvpLinkIcon,
} from './YgoIcons';

export function PvpLobbyView() {
  const serverUrl = useMultiplayerStore((s) => s.serverUrl);
  const connected = useMultiplayerStore((s) => s.connected);
  const connecting = useMultiplayerStore((s) => s.connecting);
  const searchingQueue = useMultiplayerStore((s) => s.searchingQueue);
  const socketId = useMultiplayerStore((s) => s.socketId);
  const room = useMultiplayerStore((s) => s.room);
  const chat = useMultiplayerStore((s) => s.chat);
  const error = useMultiplayerStore((s) => s.error);

  const setServerUrl = useMultiplayerStore((s) => s.setServerUrl);
  const connect = useMultiplayerStore((s) => s.connect);
  const createRoom = useMultiplayerStore((s) => s.createRoom);
  const joinRoom = useMultiplayerStore((s) => s.joinRoom);
  const spectateRoom = useMultiplayerStore((s) => s.spectateRoom);
  const isSpectator = useMultiplayerStore((s) => s.isSpectator);
  const joinQuickMatch = useMultiplayerStore((s) => s.joinQuickMatch);
  const leaveQuickMatch = useMultiplayerStore((s) => s.leaveQuickMatch);
  const updateLoadout = useMultiplayerStore((s) => s.updateLoadout);
  const setReady = useMultiplayerStore((s) => s.setReady);
  const startMatch = useMultiplayerStore((s) => s.startMatch);
  const sendChat = useMultiplayerStore((s) => s.sendChat);
  const leaveRoom = useMultiplayerStore((s) => s.leaveRoom);

  const customDecks = useDeckStore((s) => s.decks);
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);
  const myWins = useProgressionStore((s) => s.wins);
  const myLosses = useProgressionStore((s) => s.losses);
  const myRank = getRankInfo(myWins);
  const defaultDuelistName = useSettingsStore((s) => s.duelistName);
  const defaultCharacter = useSettingsStore((s) => s.preferredCharacter);

  const initialChar: CharacterId = unlockedCharacters.includes(defaultCharacter)
    ? defaultCharacter
    : 'yugi';

  const [playerName, setPlayerName] = useState(defaultDuelistName || 'Duelista');
  const [formatId, setFormatId] = useState<FormatId>('SPEED_DUEL');
  const [matchType, setMatchType] = useState<MatchType>('BO1');
  const [joinCode, setJoinCode] = useState('');
  const [charId, setCharId] = useState<CharacterId>(initialChar);
  const [skillId, setSkillId] = useState<SkillId>(
    getCharacter(initialChar).skills[0].id,
  );
  const [deckChoiceId, setDeckChoiceId] = useState<string>('');
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [pingResult, setPingResult] = useState<string | null>(null);
  const [showDeployGuide, setShowDeployGuide] = useState(false);

  const handlePingServer = async () => {
    playSfx('click');
    const cleanBase = serverUrl.replace(/\/+$/, '');
    const t0 = performance.now();
    setPingResult('Proveravam...');
    try {
      const res = await fetch(`${cleanBase}/health`);
      const ms = Math.round(performance.now() - t0);
      if (res.ok) {
        setPingResult(`✓ Online (${ms} ms)`);
      } else {
        setPingResult(`⚠️ HTTP ${res.status}`);
      }
    } catch {
      setPingResult('✕ Server nedostupan (proveri URL ili Render status)');
    }
  };

  const effectiveFormat = room ? room.formatId : formatId;
  const selectedChar = getCharacter(charId);
  const charLevel = getCharacterLevel(characterXp[charId] ?? 0).level;

  const validCustomDecks = useMemo(
    () =>
      customDecks.filter(
        (d) =>
          d.formatId === effectiveFormat &&
          validateDeck(d.mainDeck, d.extraDeck, d.formatId).valid,
      ),
    [customDecks, effectiveFormat],
  );

  const buildLoadout = (
    nextCharId = charId,
    nextSkillId = skillId,
    nextDeckId = deckChoiceId,
  ) => {
    const ch = getCharacter(nextCharId);
    const custom = validCustomDecks.find((d) => d.id === nextDeckId);
    const preset = getCharacterDeckForFormat(ch, effectiveFormat);
    return {
      characterId: nextCharId,
      skillId: nextSkillId,
      deckName: custom ? custom.name : `${ch.name} Starter`,
      mainDeck: custom ? custom.mainDeck : preset.mainDeck,
      extraDeck: custom ? custom.extraDeck : preset.extraDeck,
      sideDeck:
        custom && (custom.sideDeck?.length ?? 0) > 0
          ? custom.sideDeck
          : [12580477, 5318639, 44095762, 14558127, 97268402, 10045474],
    };
  };

  const handleCopyCode = () => {
    if (!room) return;
    void navigator.clipboard?.writeText(room.code);
    playSfx('click');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const me = room?.players.find((p) => p.socketId === socketId);
  const isHost = !!room && room.hostSocketId === socketId;
  const canStart =
    isHost && room.players.length === 2 && room.players.every((p) => p.ready);

  return (
    <div className="space-y-4 pb-6">
      {/* Header + Server Connection Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-display font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Radio className="w-5 h-5 text-emerald-400" />
            Online PvP Arena
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Authoritative Socket.io server — privatne sobe putem koda, Quick Match i anti-cheat sinhronizacija!
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-1.5 md-lp-plate border px-3 py-1 text-[10px] font-hud font-bold ${
            connected
              ? 'border-emerald-400/55 text-emerald-300'
              : 'border-white/20 text-slate-400'
          }`}
        >
          {connected ? (
            <>
              <Wifi className="w-3.5 h-3.5" /> ONLINE
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5" />{' '}
              {connecting ? 'POVEZIVANJE...' : 'OFFLINE'}
            </>
          )}
        </div>
      </div>

      {/* Server Address Config Bar + 1-Click Ping & Deploy Guide */}
      <div className="md-panel-cyan p-3.5 space-y-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-sky-300 shrink-0">
            <Server className="w-4 h-4 text-amber-400" />
            <span>PvP Server:</span>
          </div>
          <input
            type="text"
            value={serverUrl}
            onChange={(e) => setServerUrl(e.target.value)}
            className="flex-1 border border-white/15 bg-slate-950 px-3 py-1.5 text-xs font-mono text-amber-200 focus:outline-none focus:border-amber-400"
          />
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => void handlePingServer()}
              className="ygo-btn-metal border border-sky-400/50 px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-sky-200 cursor-pointer"
            >
              Ping
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                connect();
              }}
              className="ygo-btn-cyan px-3.5 py-1.5 text-xs font-hud font-black text-slate-950 cursor-pointer"
            >
              POVEŽI SE
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setServerUrl('https://yugioh-pvp-server.onrender.com');
              }}
              className="ygo-btn-metal border border-amber-400/40 px-2 py-0.5 text-[10px] font-hud text-amber-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <YgoPvpLinkIcon className="w-3.5 h-3.5" />
              Render Cloud
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setServerUrl('http://localhost:3001');
              }}
              className="ygo-btn-metal border border-white/20 px-2 py-0.5 text-[10px] font-hud text-slate-300 inline-flex items-center gap-1 cursor-pointer"
            >
              <Wifi className="w-3 h-3 text-sky-300" />
              Local Wi-Fi
            </button>
            <span className="font-mono text-slate-300">
              {pingResult ?? 'Izaberi Cloud ili Local URL pa klikni POVEŽI SE.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowDeployGuide((v) => !v)}
            className="font-bold text-amber-300 hover:underline cursor-pointer"
          >
            {showDeployGuide ? 'Sakrij uputstvo' : 'Kako podići Online Server (Render)?'}
          </button>
        </div>

        {showDeployGuide && (
          <div className="rounded-xl border border-amber-400/30 bg-slate-950/90 p-3 text-[11px] text-slate-300 space-y-1 leading-relaxed">
            <div className="font-black text-amber-300">
              3 koraka za besplatan Online PvP (Render.com):
            </div>
            <div>1. Otvori <strong>dashboard.render.com</strong> → New → <strong>Blueprint</strong> → poveži repo <code>djurke23/yugioh_game</code>.</div>
            <div>2. Render automatski čita naš <code>render.yaml</code> i podiže Socket.io server na <code>https://yugioh-pvp-server.onrender.com</code>.</div>
            <div>3. Kopiraj taj <code>https://...</code> URL ovde iznad (ti i drugar) → klikni <strong>Poveži se</strong> i igrajte sa bilo koje mreže ili 4G/5G!</div>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-xs font-bold text-rose-200">
          {error}
        </div>
      )}

      {/* NOT IN A ROOM YET: Create or Join */}
      {!room ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Player Identity & Loadout */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/85 p-4 space-y-3">
            <div className="text-xs uppercase tracking-widest text-amber-300 font-bold">
              Tvoj profil i špil
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Nadimak u duelu
              </label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                maxLength={24}
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {CHARACTER_LIST.filter((c) => unlockedCharacters.includes(c.id)).map(
                (ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setCharId(ch.id);
                      setSkillId(ch.skills[0].id);
                    }}
                    className={`rounded-xl border p-2 flex flex-col items-center gap-1 cursor-pointer ${
                      charId === ch.id
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/10 bg-slate-950/60'
                    }`}
                  >
                    <img
                      src={ch.portraitUrl}
                      alt={ch.name}
                      className="w-10 h-10 rounded-full object-cover border"
                      style={{ borderColor: ch.accentColor }}
                    />
                    <span className="text-[11px] font-bold text-white truncate w-full text-center">
                      {ch.name.split(' ')[0]}
                    </span>
                  </button>
                ),
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={skillId}
                onChange={(e) => setSkillId(e.target.value as SkillId)}
                className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs font-bold text-amber-200"
              >
                {selectedChar.skills.map((sk) => (
                  <option
                    key={sk.id}
                    value={sk.id}
                    disabled={charLevel < sk.unlockLevel}
                  >
                    ★ {sk.name}
                  </option>
                ))}
              </select>

              <select
                value={deckChoiceId}
                onChange={(e) => setDeckChoiceId(e.target.value)}
                className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs font-bold text-slate-200"
              >
                <option value="">Kanonski špil ({selectedChar.name})</option>
                {validCustomDecks.map((d) => (
                  <option key={d.id} value={d.id}>
                    ★ {d.name} ({d.mainDeck.length}+{d.extraDeck.length})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Create Room / Quick Match / Join via Code */}
          <div className="space-y-4">
            {/* Quick Matchmaking Card */}
            <div className="rounded-2xl border border-emerald-400/35 bg-gradient-to-r from-emerald-950/50 via-slate-900 to-slate-900 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-widest text-emerald-300 font-bold">
                  Quick Match (Automatski rival)
                </span>
                <span className="text-[10px] text-slate-400">
                  90s Reconnect zaštita ✓
                </span>
              </div>
              {searchingQueue ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-200 animate-pulse">
                    Tražim protivnika ({FORMAT_CONFIGS[formatId].name})...
                  </span>
                  <button
                    type="button"
                    onClick={() => leaveQuickMatch()}
                    className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 cursor-pointer"
                  >
                    Otkaži
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    const loadout = buildLoadout();
                    joinQuickMatch({
                      playerName: playerName.trim() || 'Duelista',
                      formatId,
                      ...loadout,
                      turnTimerSeconds: 90,
                    });
                  }}
                  className="ygo-btn-cyan w-full py-2.5 text-xs font-hud font-black text-slate-950 cursor-pointer shadow inline-flex items-center justify-center gap-1.5"
                >
                  <YgoDuelBladeIcon className="w-4 h-4" />
                  Pronađi Quick Match ({formatId === 'SPEED_DUEL' ? 'Speed Duel' : 'Classic'})
                </button>
              )}
            </div>

            <div className="rounded-2xl border border-amber-400/30 bg-slate-900/85 p-4 space-y-3">
              <div className="text-xs uppercase tracking-widest text-amber-300 font-bold">
                Kreiraj privatnu sobu
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['SPEED_DUEL', 'CLASSIC_DM', 'RUSH_DUEL'] as FormatId[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setFormatId(fmt);
                      setDeckChoiceId('');
                    }}
                    className={`rounded-xl border p-2 text-xs font-bold cursor-pointer ${
                      formatId === fmt
                        ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                        : 'border-white/10 bg-slate-950 text-slate-400'
                    }`}
                  >
                    {FORMAT_CONFIGS[fmt].name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['BO1', '1 Partija (BO1)'],
                    ['BO3', 'Turnirski Best-of-3 + Side Deck'],
                  ] as [MatchType, string][]
                ).map(([mt, lbl]) => (
                  <button
                    key={mt}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setMatchType(mt);
                    }}
                    className={`rounded-xl border py-2 px-2.5 text-[11px] font-bold cursor-pointer ${
                      matchType === mt
                        ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200'
                        : 'border-white/10 bg-slate-950 text-slate-400'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  const loadout = buildLoadout();
                  createRoom({
                    playerName: playerName.trim() || 'Duelista',
                    formatId,
                    matchType,
                    ...loadout,
                    turnTimerSeconds: 90,
                  });
                }}
                className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 py-3 text-sm font-black text-slate-950 cursor-pointer shadow"
              >
                Kreiraj sobu i dobij kod ({matchType})
              </button>
            </div>

            <div className="rounded-2xl border border-sky-400/30 bg-slate-900/85 p-4 space-y-3">
              <div className="text-xs uppercase tracking-widest text-sky-300 font-bold">
                Pridruži se sobi putem koda
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Unesi kod (npr. DM7K4P)"
                  maxLength={8}
                  className="flex-1 rounded-xl border border-white/15 bg-slate-950 px-3 py-2.5 text-sm font-mono font-black tracking-widest text-white uppercase focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  disabled={joinCode.trim().length < 4}
                  onClick={() => {
                    playSfx('click');
                    const loadout = buildLoadout();
                    joinRoom({
                      code: joinCode.trim().toUpperCase(),
                      playerName: playerName.trim() || 'Duelista',
                      ...loadout,
                    });
                  }}
                  className="rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-40 px-4 py-2.5 text-xs font-black text-slate-950 cursor-pointer"
                >
                  IGRAJ
                </button>
                <button
                  type="button"
                  disabled={joinCode.trim().length < 4}
                  onClick={() => {
                    playSfx('click');
                    spectateRoom({
                      code: joinCode.trim().toUpperCase(),
                      spectatorName: playerName.trim() || 'Gledalac',
                    });
                  }}
                  className="rounded-xl border border-fuchsia-400/60 bg-fuchsia-500/20 hover:bg-fuchsia-500/30 disabled:opacity-40 px-3 py-2.5 text-xs font-black text-fuchsia-200 cursor-pointer"
                  title="Uđi u sobu kao gledalac uživo (Spectator Mode)"
                >
                  👁️ GLEDAJ
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ACTIVE LOBBY VIEW */
        <div className="rounded-3xl border border-amber-400/35 bg-slate-900/90 p-5 space-y-5 shadow-2xl">
          {/* Room Code Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-amber-300 font-bold">
                Kod privatne sobe ({FORMAT_CONFIGS[room.formatId].name})
              </div>
              <div className="flex items-center gap-2.5 mt-1">
                <span className="text-3xl font-mono font-black tracking-[0.2em] text-white">
                  {room.code}
                </span>
                {room.matchType === 'BO3' && (
                  <span className="rounded-lg border border-fuchsia-400/50 bg-fuchsia-500/20 px-2 py-1 text-[10px] font-hud font-black text-fuchsia-200">
                    BO3 · {room.matchScore.P1}–{room.matchScore.P2} (G{room.currentGameNumber})
                  </span>
                )}
                {room.spectatorCount > 0 && (
                  <span className="rounded-lg border border-sky-400/45 bg-sky-500/15 px-2 py-1 text-[10px] font-hud font-bold text-sky-200">
                    👁️ {room.spectatorCount}
                  </span>
                )}
                {isSpectator && (
                  <span className="rounded-lg border border-amber-400/60 bg-amber-500/20 px-2 py-1 text-[10px] font-hud font-black text-amber-200">
                    SPECTATOR
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? 'Kopirano!' : 'Kopiraj'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playSfx('click');
                leaveRoom();
              }}
              className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-200 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Napusti sobu
            </button>
          </div>

          {/* Players Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {([0, 1] as const).map((slotIdx) => {
              const p = room.players[slotIdx];
              if (!p) {
                return (
                  <div
                    key={slotIdx}
                    className="rounded-2xl border border-dashed border-white/15 bg-slate-950/50 p-6 flex flex-col items-center justify-center text-center gap-2"
                  >
                    <Users className="w-7 h-7 text-slate-500" />
                    <div className="text-sm font-bold text-slate-300">
                      Čeka se protivnik...
                    </div>
                    <div className="text-xs text-slate-500">
                      Pošalji drugaru kod{' '}
                      <strong className="text-amber-300 font-mono">
                        {room.code}
                      </strong>
                    </div>
                  </div>
                );
              }
              const ch = getCharacter(p.characterId);
              const sk = ch.skills.find((s) => s.id === p.skillId);
              return (
                <div
                  key={p.socketId}
                  className={`rounded-2xl border p-4 flex items-center gap-3.5 ${
                    p.ready
                      ? 'border-emerald-400/50 bg-emerald-950/20'
                      : 'border-white/10 bg-slate-950/70'
                  }`}
                >
                  <img
                    src={ch.portraitUrl}
                    alt={ch.name}
                    className="w-14 h-14 rounded-2xl object-cover border-2 shrink-0"
                    style={{ borderColor: ch.accentColor }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-sm text-white truncate">
                        {p.name} ({p.playerId})
                      </span>
                      {p.ready ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" /> Spreman
                        </span>
                      ) : (
                        <span className="text-[10px] text-amber-300 font-bold">
                          Bira špil...
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      {ch.name} · ★ {sk?.name}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Špil: {p.deckName} ({p.mainDeckCount}+{p.extraDeckCount})
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Loadout Switcher inside Lobby */}
          {me && (
            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-slate-400">
                Promeni špil u lobiju:
              </span>
              <select
                value={charId}
                onChange={(e) => {
                  const nextChar = e.target.value as CharacterId;
                  const nextSkill = getCharacter(nextChar).skills[0].id;
                  setCharId(nextChar);
                  setSkillId(nextSkill);
                  updateLoadout(buildLoadout(nextChar, nextSkill, deckChoiceId));
                }}
                className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white"
              >
                {CHARACTER_LIST.filter((c) =>
                  unlockedCharacters.includes(c.id),
                ).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={deckChoiceId}
                onChange={(e) => {
                  setDeckChoiceId(e.target.value);
                  updateLoadout(buildLoadout(charId, skillId, e.target.value));
                }}
                className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-amber-200"
              >
                <option value="">Kanonski špil</option>
                {validCustomDecks.map((d) => (
                  <option key={d.id} value={d.id}>
                    ★ {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Lobby Chat */}
          <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-3 space-y-2">
            <div className="max-h-28 overflow-y-auto space-y-1 text-xs">
              {chat.length === 0 ? (
                <div className="text-slate-500 text-[11px]">
                  Lobi čet — pozdravi protivnika pre duela!
                </div>
              ) : (
                chat.map((m) => (
                  <div key={m.id} className="text-slate-200">
                    <strong className="text-amber-300">{m.sender}:</strong>{' '}
                    {m.message}
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                sendChat(chatInput);
                setChatInput('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Napiši poruku..."
                className="flex-1 rounded-xl border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-white/10 hover:bg-white/20 px-3 py-1.5 text-amber-300 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

          {/* Ready & Start Controls */}
          <div className="flex flex-wrap items-center justify-end gap-3">
            {me && (
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setReady(!me.ready);
                }}
                className={`rounded-xl px-5 py-2.5 text-sm font-black cursor-pointer ${
                  me.ready
                    ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                    : 'bg-emerald-400 text-slate-950'
                }`}
              >
                {me.ready ? 'Spreman ✓ (Otkaži)' : 'Označi kao Spreman'}
              </button>
            )}

            {isHost && (
              <button
                type="button"
                disabled={!canStart}
                onClick={() => {
                  playSfx('ace_summon');
                  startMatch();
                }}
                className="ygo-btn-gold disabled:opacity-35 px-6 py-2.5 text-sm font-hud font-black text-slate-950 flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                ZAPOČNI ONLINE DUEL!
              </button>
            )}
          </div>
        </div>
      )}

      {/* Global Duel Arena Leaderboard & Friends Invite Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="md-panel-gold p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-hud font-bold uppercase tracking-widest text-amber-300 inline-flex items-center gap-1.5">
              <YgoCupTrophyIcon className="w-4 h-4" />
              GLOBAL LEADERBOARD
            </div>
            <span className="text-[10px] font-hud text-slate-300">
              TVOJ SKOR: {myWins}W / {myLosses}L · {myRank.label}
            </span>
          </div>
          <div className="space-y-1.5">
            {[
              { name: 'PharaohYugi', rank: 'King of Games', wins: 42, char: 'yugi' as CharacterId },
              { name: 'KaibaCorp_CEO', rank: 'King of Games', wins: 37, char: 'kaiba' as CharacterId },
              { name: 'MasterOfFaster', rank: 'Legend', wins: 24, char: 'jack' as CharacterId },
              { name: 'LinkPlaymaker', rank: 'Platinum', wins: 17, char: 'yusaku' as CharacterId },
              { name: `${playerName} (TI)`, rank: myRank.label, wins: myWins, char: charId, isMe: true },
            ]
              .sort((a, b) => b.wins - a.wins)
              .map((row, idx) => (
                <div
                  key={`${row.name}_${idx}`}
                  className={`flex items-center justify-between px-2.5 py-1.5 border text-xs ${
                    row.isMe
                      ? 'border-amber-400/70 bg-amber-400/15 text-amber-100 font-bold'
                      : 'border-white/10 bg-slate-950/75 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-hud text-[10px] text-amber-300 w-5">
                      #{idx + 1}
                    </span>
                    <img
                      src={getCharacter(row.char).portraitUrl}
                      alt={row.name}
                      className="w-6 h-6 object-cover object-top border border-white/25 shrink-0"
                    />
                    <span className="truncate font-display font-bold">{row.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-sky-300">{row.rank}</span>
                    <span className="font-hud text-[10px] text-emerald-300">{row.wins}W</span>
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div className="md-panel-cyan p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="text-xs font-hud font-bold uppercase tracking-widest text-sky-300 inline-flex items-center gap-1.5">
              <YgoPvpLinkIcon className="w-4 h-4" />
              POZOVI PRIJATELJA (4G / 5G / WI-FI)
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Napravi privatnu sobu i pošalji drugaru 6-cifreni kod ili podeli direktan poziv. Sve partije sinhronizuju špilove, rank i reprize na oblaku (Podešavanja → Cloud Sync).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const msg = room
                  ? `Uđi u moj Yu-Gi-Oh! Duel Arena meč! Kod sobe: ${room.code} | Server: ${serverUrl}`
                  : `Hajde na Yu-Gi-Oh! Duel Arena PvP! Server: ${serverUrl}`;
                if (navigator.share) {
                  void navigator.share({ title: 'Yu-Gi-Oh! Duel Arena PvP', text: msg });
                } else {
                  void navigator.clipboard?.writeText(msg);
                }
                playSfx('click');
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="ygo-btn-cyan px-4 py-2 text-xs font-hud font-black text-slate-950 flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {copied ? 'POZIV KOPIRAN ✓' : 'PODELI POZIV ZA DUEL'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
