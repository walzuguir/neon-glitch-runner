
import React, { useState, useEffect } from 'react';
import { Cpu, Shield, Target, Volume2, VolumeX, ChevronRight, Lock, Play, RefreshCw, Layers, Ghost, Smile, Rocket, Sparkles, Trophy, Star, Palette, CloudUpload, HardDriveDownload } from 'lucide-react';
import GameCanvas from './components/GameCanvas';
import { GameState, GamePhase, StatsMap, SkinStyle } from './types';
import { generateGameOverMessage } from './services/geminiService';
import { audioService } from './services/audioService';
import { PHASE_GOALS, SECTOR_NAMES } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [activePhase, setActivePhase] = useState<GamePhase>(GamePhase.PHASE_1);
  const [selectedSkin, setSelectedSkin] = useState<SkinStyle>('CLASSIC');
  const [unlockedPhases, setUnlockedPhases] = useState<number>(1);
  const [sectorStats, setSectorStats] = useState<StatsMap>({});
  const [currentScore, setCurrentScore] = useState(0);
  const [gameOverMsg, setGameOverMsg] = useState("Ops! Alguém tropeçou nos fios...");
  const [isMuted, setIsMuted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [jumpCharges, setJumpCharges] = useState(1);
  const [hackProgress, setHackProgress] = useState(0);
  const [isInvisible, setIsInvisible] = useState(false);

  useEffect(() => {
    const savedUnlocked = localStorage.getItem('explorer_progression');
    if (savedUnlocked) setUnlockedPhases(parseInt(savedUnlocked));

    const savedStats = localStorage.getItem('explorer_sector_stats');
    if (savedStats) setSectorStats(JSON.parse(savedStats));

    const savedSkin = localStorage.getItem('explorer_selected_skin');
    if (savedSkin) setSelectedSkin(savedSkin as SkinStyle);
  }, []);

  const saveProgression = (phase: number, score: number) => {
    const newStats = { ...sectorStats };
    const currentPhaseStat = newStats[activePhase] || { bestScore: 0, completed: false };
    
    newStats[activePhase] = {
      bestScore: Math.max(currentPhaseStat.bestScore, score),
      completed: score >= (PHASE_GOALS as any)[activePhase]
    };
    
    setSectorStats(newStats);
    localStorage.setItem('explorer_sector_stats', JSON.stringify(newStats));

    if (score >= (PHASE_GOALS as any)[activePhase]) {
        const nextUnlocked = Math.max(unlockedPhases, phase + 1);
        if (nextUnlocked <= 10) {
            if (nextUnlocked > unlockedPhases) {
              audioService.playUnlock();
            }
            setUnlockedPhases(nextUnlocked);
            localStorage.setItem('explorer_progression', nextUnlocked.toString());
        }
    }
  };

  const manualSave = () => {
    setIsSaving(true);
    audioService.playCollect();
    // Simulate cloud sync delay
    setTimeout(() => {
        localStorage.setItem('explorer_progression', unlockedPhases.toString());
        localStorage.setItem('explorer_sector_stats', JSON.stringify(sectorStats));
        localStorage.setItem('explorer_selected_skin', selectedSkin);
        setIsSaving(false);
    }, 1500);
  };

  const handleGameOver = async (score: number) => {
    setGameState(GameState.GAMEOVER);
    saveProgression(activePhase, score);
    const msg = await generateGameOverMessage(score);
    setGameOverMsg(msg);
  };

  const handlePhaseComplete = () => {
    saveProgression(activePhase, (PHASE_GOALS as any)[activePhase]);
    setGameState(GameState.PHASE_COMPLETE);
  };

  const startPhase = (phase: GamePhase) => {
    setActivePhase(phase);
    setGameState(GameState.PLAYING);
    setCurrentScore(0);
    setIsInvisible(false);
    audioService.startMusic();
  };

  const openPhaseSelect = () => {
    setGameState(GameState.PHASE_SELECT);
    audioService.startMusic();
  };

  const openSkinSelect = () => {
    setGameState(GameState.SKIN_SELECT);
    audioService.startMusic();
  };

  const selectSkinStyle = (skin: SkinStyle) => {
    setSelectedSkin(skin);
    localStorage.setItem('explorer_selected_skin', skin);
    audioService.playCollect();
  };

  const toggleMute = () => {
    const m = !isMuted;
    setIsMuted(m);
    audioService.setMuted(m);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#090912] font-['Rajdhani']">
      
      {/* HUD SUPERIOR */}
      <div className="w-full max-w-[840px] flex justify-between items-center mb-6 px-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-gradient-to-br from-magenta-400 to-indigo-600 rounded-[22px] shadow-lg">
            <Rocket className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-widest text-white italic uppercase">Cyber.Bot</h1>
            <div className="flex gap-2 text-[10px] font-bold">
              <span className="text-cyan-400 uppercase">SECTOR_0{activePhase}: {SECTOR_NAMES[activePhase]}</span>
              <span className="text-white/20">|</span>
              <span className="text-magenta-400">BEST: {sectorStats[activePhase]?.bestScore || 0}m</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-8">
          <div className="text-right">
            <p className="text-[10px] text-white/40 font-bold uppercase tracking-tighter">Distância</p>
            <p className="text-3xl font-black neon-text-cyan italic">
                {currentScore}/{ (PHASE_GOALS as any)[activePhase]}m
            </p>
          </div>
          <button onClick={toggleMute} className="p-3 bg-white/5 hover:bg-white/10 rounded-full transition-all">
            {isMuted ? <VolumeX className="text-white/40" size={20} /> : <Volume2 className="text-magenta-400" size={20} />}
          </button>
        </div>
      </div>

      <div className="relative group">
        <GameCanvas 
          gameState={gameState} 
          activePhase={activePhase}
          selectedSkin={selectedSkin}
          onGameOver={handleGameOver} 
          onScoreUpdate={setCurrentScore}
          onStatusUpdate={(jc, hp, inv) => { 
            setJumpCharges(jc); 
            setHackProgress(hp); 
            setIsInvisible(inv);
          }}
          onPhaseComplete={handlePhaseComplete}
        />

        {/* MODAIS */}
        {gameState === GameState.START && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center text-center p-8 z-10 rounded-[40px]">
            <Star className="text-yellow-400 mb-4 animate-spin-slow" size={64} />
            <h2 className="text-5xl font-black text-white mb-2 italic tracking-tighter">CYBER EXPLORER</h2>
            <p className="text-white/60 mb-10 max-w-sm font-bold uppercase tracking-widest text-sm">
                10 Setores de Desafios • Novas Habilidades • Recordes Salvos
            </p>
            <div className="flex flex-col gap-4">
                <div className="flex gap-4">
                    <button 
                    onClick={openPhaseSelect}
                    className="px-12 py-5 bg-gradient-to-r from-magenta-500 to-indigo-600 text-white font-black text-xl rounded-3xl hover:scale-105 transition-all shadow-2xl"
                    >
                    EXPEDIÇÃO
                    </button>
                    <button 
                    onClick={openSkinSelect}
                    className="px-8 py-5 bg-white/5 border border-white/10 text-white font-black text-xl rounded-3xl hover:bg-white/10 transition-all"
                    >
                    <Palette className="inline mr-2" /> VISUAL
                    </button>
                </div>
                <button 
                onClick={manualSave}
                disabled={isSaving}
                className={`flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold uppercase text-xs transition-all ${isSaving ? 'bg-cyan-400/20 text-cyan-400' : 'bg-white/5 text-white/40 hover:text-white hover:bg-white/10'}`}
                >
                {isSaving ? <><RefreshCw className="animate-spin" size={14} /> Sincronizando...</> : <><CloudUpload size={14} /> Salvar Progresso</>}
                </button>
            </div>
          </div>
        )}

        {gameState === GameState.SKIN_SELECT && (
          <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center p-8 z-10 rounded-[40px]">
             <h2 className="text-3xl font-black text-white mb-8 tracking-widest uppercase italic">MODULARIZAÇÃO DE VISUAL</h2>
             <div className="grid grid-cols-3 gap-6 w-full max-w-xl">
                {(['CLASSIC', 'PHANTOM', 'MAGMA'] as SkinStyle[]).map(skin => (
                    <button
                        key={skin}
                        onClick={() => selectSkinStyle(skin)}
                        className={`p-6 rounded-3xl border-2 flex flex-col items-center gap-4 transition-all ${
                            selectedSkin === skin ? 'border-cyan-400 bg-cyan-400/20 scale-105' : 'border-white/10 bg-white/5 hover:border-white/30'
                        }`}
                    >
                        <div className={`w-12 h-16 rounded-xl flex items-center justify-center ${
                            skin === 'CLASSIC' ? 'bg-cyan-400 shadow-[0_0_15px_rgba(0,243,255,0.4)]' : skin === 'PHANTOM' ? 'bg-purple-600 shadow-[0_0_15px_rgba(147,51,234,0.4)]' : 'bg-orange-600 shadow-[0_0_15px_rgba(234,88,12,0.4)]'
                        }`}>
                            <Smile className="text-white" size={24} />
                        </div>
                        <span className="font-black text-sm uppercase">{skin}</span>
                    </button>
                ))}
             </div>
             <button onClick={() => setGameState(GameState.START)} className="mt-12 px-10 py-4 bg-white text-black font-black rounded-2xl uppercase hover:scale-105 transition-all">Confirmar Visual</button>
          </div>
        )}

        {gameState === GameState.PHASE_SELECT && (
          <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center p-6 z-10 rounded-[40px] overflow-y-auto">
            <h2 className="text-2xl font-black text-white mb-6 tracking-widest uppercase italic">MAPEAMENTO DE NEURÔNIOS</h2>
            <div className="grid grid-cols-5 gap-3 w-full max-w-2xl px-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(p => {
                    const isLocked = p > unlockedPhases;
                    const best = sectorStats[p]?.bestScore || 0;
                    const comp = sectorStats[p]?.completed;
                    return (
                        <button
                            key={p}
                            disabled={isLocked}
                            onClick={() => startPhase(p as GamePhase)}
                            className={`relative p-4 rounded-2xl border-2 flex flex-col items-center gap-1 transition-all ${
                                isLocked ? 'border-white/5 bg-white/5 opacity-40 cursor-not-allowed' : 
                                comp ? 'border-green-500/50 bg-green-500/10 hover:bg-green-500/20 shadow-[inset_0_0_20px_rgba(34,197,94,0.1)]' : 'border-magenta-500/30 bg-magenta-500/5 hover:bg-magenta-500/20'
                            }`}
                        >
                            {isLocked ? <Lock size={16} className="text-white/20" /> : <Layers size={16} className="text-magenta-400" />}
                            <span className="text-sm font-black italic">S0{p}</span>
                            <span className="text-[8px] font-bold text-white/40">{best}m</span>
                            {comp && <Trophy size={10} className="absolute top-2 right-2 text-yellow-400 shadow-glow" />}
                        </button>
                    );
                })}
            </div>
            <button onClick={() => setGameState(GameState.START)} className="mt-8 text-white/30 hover:text-white uppercase text-xs font-bold">Menu Principal</button>
          </div>
        )}

        {gameState === GameState.GAMEOVER && (
          <div className="absolute inset-0 bg-[#120510]/95 backdrop-blur-xl flex flex-col items-center justify-center text-center p-8 z-10 rounded-[40px]">
            <h2 className="text-5xl font-black text-white mb-2 italic uppercase tracking-tighter">REBOOT_FAIL</h2>
            <p className="text-magenta-400 font-bold mb-8 max-w-sm italic leading-tight uppercase text-sm">"{gameOverMsg}"</p>
            <div className="flex gap-4">
              <button onClick={() => startPhase(activePhase)} className="flex items-center gap-3 px-12 py-5 bg-white text-black rounded-3xl font-black hover:bg-magenta-400 transition-all uppercase shadow-2xl">
                Tentar Novamente
              </button>
              <button onClick={() => setGameState(GameState.PHASE_SELECT)} className="px-10 py-5 bg-white/5 border border-white/10 rounded-3xl text-white font-bold hover:bg-white/10 transition-all uppercase">
                Mudar Setor
              </button>
            </div>
          </div>
        )}

        {gameState === GameState.PHASE_COMPLETE && (
          <div className="absolute inset-0 bg-[#051010]/95 backdrop-blur-xl flex flex-col items-center justify-center text-center p-8 z-10 rounded-[40px]">
            <Sparkles className="text-green-400 mb-4" size={64} />
            <h2 className="text-5xl font-black text-white mb-2 italic uppercase">SINCRONIZADO!</h2>
            <p className="text-cyan-400 font-bold mb-10 max-w-md uppercase tracking-widest text-sm">
                Setor 0{activePhase} Finalizado com sucesso. Módulo cerebral expandido.
            </p>
            <button onClick={() => setGameState(GameState.PHASE_SELECT)} className="px-16 py-6 bg-gradient-to-r from-green-400 to-cyan-500 text-black font-black text-2xl rounded-[30px] hover:scale-105 transition-all shadow-2xl uppercase">
              SEGUIR EM FRENTE
            </button>
          </div>
        )}
      </div>

      {/* FOOTER ABILITIES */}
      <div className="w-full max-w-[840px] mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="hud-bar p-5 rounded-[30px] shadow-lg border-white/5">
          <div className="flex justify-between items-center mb-3">
             <span className="text-[10px] font-black uppercase text-white/50 tracking-widest">Impulso Neural [Space]</span>
             {activePhase < 2 && <Lock size={12} className="text-white/20" />}
          </div>
          <div className="flex gap-2">
            <div className={`flex-1 h-3 rounded-full ${jumpCharges >= 1 ? 'bg-cyan-400 shadow-[0_0_12px_rgba(0,243,255,0.6)]' : 'bg-white/5'}`} />
            {activePhase >= 2 && <div className={`flex-1 h-3 rounded-full ${jumpCharges >= 2 ? 'bg-cyan-400 shadow-[0_0_12px_rgba(0,243,255,0.6)]' : 'bg-white/5'}`} />}
          </div>
        </div>

        <div className="hud-bar p-5 rounded-[30px] shadow-lg border-white/5">
          <div className="flex justify-between items-center mb-3">
             <span className="text-[10px] font-black uppercase text-white/50 tracking-widest">Protocolo Varredura [F]</span>
             {activePhase < 3 ? <Lock size={12} className="text-white/20" /> : <span className="text-magenta-400 font-black text-xs italic">{Math.floor(hackProgress)}%</span>}
          </div>
          <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden relative">
            <div className={`h-full bg-magenta-500 transition-all duration-300 ${hackProgress >= 100 ? 'animate-pulse shadow-[0_0_20px_rgba(255,0,255,0.8)]' : 'shadow-[0_0_15px_rgba(255,0,255,0.4)]'}`} style={{ width: `${hackProgress}%` }} />
            {hackProgress >= 100 && <div className="absolute inset-0 flex items-center justify-center text-[8px] font-black text-white animate-pulse">READY</div>}
          </div>
        </div>

        <div className="hud-bar p-5 rounded-[30px] shadow-lg border-white/5">
          <div className="flex justify-between items-center mb-3">
             <span className="text-[10px] font-black uppercase text-white/50 tracking-widest">Dobra Espacial [Shift]</span>
             {activePhase < 4 ? <Lock size={12} className="text-white/20" /> : <span className="text-green-400 font-black text-xs">ONLINE</span>}
          </div>
          <div className="w-full h-3 bg-white/5 rounded-full relative">
            {activePhase >= 4 ? <div className="h-full bg-green-400 shadow-[0_0_12px_rgba(74,222,128,0.4)]" /> : <div className="absolute inset-0 flex items-center justify-center opacity-20"><Lock size={8}/></div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
