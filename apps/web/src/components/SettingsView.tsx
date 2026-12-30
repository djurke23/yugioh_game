import {
  Hand,
  HelpCircle,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useSettingsStore } from '../stores/settingsStore';
import { playSfx } from '../utils/soundFx';

interface SettingsViewProps {
  onReplayOnboarding: () => void;
}

export function SettingsView({ onReplayOnboarding }: SettingsViewProps) {
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const animationSpeed = useSettingsStore((s) => s.animationSpeed);
  const defaultFormat = useSettingsStore((s) => s.defaultFormat);
  const preferredCharacter = useSettingsStore((s) => s.preferredCharacter);
  const dragToPlayEnabled = useSettingsStore((s) => s.dragToPlayEnabled);
  const showHints = useSettingsStore((s) => s.showHints);

  const setSfxEnabled = useSettingsStore((s) => s.setSfxEnabled);
  const setAnimationSpeed = useSettingsStore((s) => s.setAnimationSpeed);
  const setDefaultFormat = useSettingsStore((s) => s.setDefaultFormat);
  const setPreferredCharacter = useSettingsStore((s) => s.setPreferredCharacter);
  const setDragToPlayEnabled = useSettingsStore((s) => s.setDragToPlayEnabled);
  const setShowHints = useSettingsStore((s) => s.setShowHints);
  const resetOnboarding = useSettingsStore((s) => s.resetOnboarding);

  return (
    <div className="space-y-4 pb-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-black text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-amber-400" />
          Podešavanja
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Prilagodi zvuk, animacije, prevlačenje karata i podrazumevani format duela.
        </p>
      </div>

      <div className="space-y-3">
        {/* SFX Toggle */}
        <SettingRow
          icon={sfxEnabled ? Volume2 : VolumeX}
          title="Zvučni efekti (SFX)"
          description="Sintetisani zvuci za prizivanje, magije, zamke, napade i štetu."
        >
          <div className="flex items-center gap-2">
            {sfxEnabled && (
              <button
                type="button"
                onClick={() => playSfx('ace_summon')}
                className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-[11px] font-bold text-amber-300 cursor-pointer"
              >
                Test
              </button>
            )}
            <Toggle
              checked={sfxEnabled}
              onChange={(v) => {
                setSfxEnabled(v);
                if (v) playSfx('click');
              }}
            />
          </div>
        </SettingRow>

        {/* Animation Speed */}
        <SettingRow
          icon={Zap}
          title="Brzina animacija"
          description="Brži mod ubrzava banere, napade i poteze AI protivnika."
        >
          <div className="inline-flex rounded-xl bg-slate-950 border border-white/10 p-0.5">
            {(['normal', 'fast'] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => {
                  playSfx('click');
                  setAnimationSpeed(sp);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  animationSpeed === sp
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400'
                }`}
              >
                {sp === 'normal' ? 'Normalna' : 'Brza'}
              </button>
            ))}
          </div>
        </SettingRow>

        {/* Drag & Drop Toggle */}
        <SettingRow
          icon={Hand}
          title="Prevlačenje karata (Drag & Drop)"
          description="Prevuci kartu iz ruke direktno na tablu za Summon ili aktivaciju."
        >
          <Toggle
            checked={dragToPlayEnabled}
            onChange={(v) => {
              playSfx('click');
              setDragToPlayEnabled(v);
            }}
          />
        </SettingRow>

        {/* Show Hints */}
        <SettingRow
          icon={HelpCircle}
          title="Saveti tokom duela"
          description="Prikazuje kratka uputstva u srednjoj traci table."
        >
          <Toggle
            checked={showHints}
            onChange={(v) => {
              playSfx('click');
              setShowHints(v);
            }}
          />
        </SettingRow>

        {/* Default Format & Character */}
        <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
          <div className="font-bold text-sm text-white">Podrazumevani duel</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDefaultFormat('CLASSIC_DM')}
              className={`rounded-xl border p-2.5 text-xs font-bold cursor-pointer ${
                defaultFormat === 'CLASSIC_DM'
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-slate-950/60 text-slate-400'
              }`}
            >
              Classic (8000 LP · 5+5)
            </button>
            <button
              type="button"
              onClick={() => setDefaultFormat('SPEED_DUEL')}
              className={`rounded-xl border p-2.5 text-xs font-bold cursor-pointer ${
                defaultFormat === 'SPEED_DUEL'
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-slate-950/60 text-slate-400'
              }`}
            >
              Speed Duel (4000 LP · 3+3)
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPreferredCharacter('YUGI')}
              className={`rounded-xl border p-2.5 text-xs font-bold cursor-pointer ${
                preferredCharacter === 'YUGI'
                  ? 'border-violet-400 bg-violet-500/20 text-violet-200'
                  : 'border-white/10 bg-slate-950/60 text-slate-400'
              }`}
            >
              Yugi Muto
            </button>
            <button
              type="button"
              onClick={() => setPreferredCharacter('KAIBA')}
              className={`rounded-xl border p-2.5 text-xs font-bold cursor-pointer ${
                preferredCharacter === 'KAIBA'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-white/10 bg-slate-950/60 text-slate-400'
              }`}
            >
              Seto Kaiba
            </button>
          </div>
        </div>

        {/* Replay Onboarding */}
        <button
          type="button"
          onClick={() => {
            playSfx('click');
            resetOnboarding();
            onReplayOnboarding();
          }}
          className="w-full rounded-2xl border border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/20 p-4 flex items-center justify-center gap-2 text-sm font-bold text-amber-300 transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Prikaži uvodni Splash &amp; Onboarding ponovo
        </button>
      </div>
    </div>
  );
}

function SettingRow({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 flex items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-amber-300 shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="font-bold text-sm text-white">{title}</div>
          <div className="text-xs text-slate-400 mt-0.5">{description}</div>
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
        checked ? 'bg-amber-400' : 'bg-slate-700'
      }`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-slate-950 shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
