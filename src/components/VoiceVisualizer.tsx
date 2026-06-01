import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Sparkles } from 'lucide-react';

interface VoiceVisualizerProps {
  isAiSpeaking: boolean;
  isUserSpeaking: boolean;
  userVolume?: number; // 0 to 100
  lang: 'en' | 'fr';
  onSpeechRecognized?: (text: string) => void;
}

export default function VoiceVisualizer({
  isAiSpeaking,
  isUserSpeaking,
  lang,
  onSpeechRecognized
}: VoiceVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isMicListening, setIsMicListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  
  // Web Audio refs for user mic visualization
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  // Speech Recognition ref
  const recognitionRef = useRef<any>(null);

  // Simulated AI wave phase
  const phaseRef = useRef(0);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = lang === 'fr' ? 'fr-FR' : 'en-US';

      recognition.onstart = () => {
        setIsMicListening(true);
        setSpeechError(null);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        if (event.error === 'not-allowed') {
          setSpeechError(lang === 'fr' ? 'Microphone non autorisé' : 'Mic permission denied');
        } else {
          setSpeechError(event.error);
        }
        setIsMicListening(false);
        stopAudioAnalysis();
      };

      recognition.onend = () => {
        setIsMicListening(false);
        stopAudioAnalysis();
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript && onSpeechRecognized) {
          onSpeechRecognized(transcript);
        }
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      stopAudioAnalysis();
    };
  }, [lang]);

  // Handle lang changes
  useEffect(() => {
    if (recognitionRef.current) {
      recognitionRef.current.lang = lang === 'fr' ? 'fr-FR' : 'en-US';
    }
  }, [lang]);

  // Start micro capture & analyzer
  const startAudioAnalysis = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;
      dataArrayRef.current = dataArray;
      sourceRef.current = source;
    } catch (err) {
      console.error('Error starting audio analyzer', err);
    }
  };

  const stopAudioAnalysis = () => {
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    dataArrayRef.current = null;
  };

  const toggleMic = () => {
    if (!recognitionRef.current) {
      alert(lang === 'fr' ? 'Reconnaissance vocale non supportée sur ce navigateur.' : 'Speech recognition is not supported on this browser.');
      return;
    }

    if (isMicListening) {
      recognitionRef.current.stop();
      setIsMicListening(false);
      stopAudioAnalysis();
    } else {
      setSpeechError(null);
      recognitionRef.current.start();
      startAudioAnalysis();
    }
  };

  // Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      
      // Clear with dark atmospheric alpha trail for vector glow
      ctx.fillStyle = 'rgba(11, 14, 25, 0.15)';
      ctx.fillRect(0, 0, width, height);

      // Draw subtle grid lines
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let i = 20; i < width; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, height);
        ctx.stroke();
      }
      for (let j = 20; j < height; j += 40) {
        ctx.beginPath();
        ctx.moveTo(0, j);
        ctx.lineTo(width, j);
        ctx.stroke();
      }

      // Draw holographic circles references
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.04)';
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 80, 0, Math.PI * 2);
      ctx.stroke();
      
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 140, 0, Math.PI * 2);
      ctx.stroke();

      // Retrieve audio data if mic is active
      let soundEnergy = 0;
      if (analyserRef.current && dataArrayRef.current) {
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);
        const sum = dataArrayRef.current.reduce((a, b) => a + b, 0);
        soundEnergy = sum / dataArrayRef.current.length; // 0 to 255 range usually
      }

      // Animate phase based on states
      let speed = 0.03;
      let amplitude = 12;

      if (isAiSpeaking) {
        speed = 0.08;
        amplitude = 35;
      } else if (isMicListening) {
        speed = 0.05 + (soundEnergy / 500);
        amplitude = 15 + (soundEnergy / 3);
      } else if (isUserSpeaking) {
        speed = 0.07;
        amplitude = 25;
      } else {
        // Idle breathing mode
        speed = 0.02;
        amplitude = 8;
      }

      phaseRef.current += speed;

      // Draw 3 layered glowing holographic waveforms (Sine-based)
      const layers = [
        { color: 'rgba(0, 240, 255, 0.6) ', width: 2.5, freqDivider: 50, phaseOffset: 0 },
        { color: 'rgba(189, 0, 255, 0.45)', width: 1.8, freqDivider: 35, phaseOffset: Math.PI / 3 },
        { color: 'rgba(0, 255, 204, 0.3) ', width: 1.2, freqDivider: 25, phaseOffset: -Math.PI / 3 },
      ];

      layers.forEach((layer) => {
        ctx.shadowBlur = 12;
        ctx.shadowColor = layer.color.trim();

        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.width;
        ctx.beginPath();

        for (let x = 0; x < width; x++) {
          // Fade amplitude near left and right edges for futuristic encapsulated capsule look
          const edgeFade = Math.sin((x / width) * Math.PI);
          const y = height / 2 + Math.sin(x / layer.freqDivider + phaseRef.current + layer.phaseOffset) * amplitude * edgeFade;
          
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      });

      // Reset shadow
      ctx.shadowBlur = 0;

      // Draw rotating quantum dashboard widgets
      const time = Date.now() * 0.001;
      
      // Radar sweeping line simulation
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(width / 2, height / 2);
      ctx.lineTo(
        width / 2 + Math.cos(time) * 140,
        height / 2 + Math.sin(time) * 140
      );
      ctx.stroke();

      // UI corner lines info
      ctx.fillStyle = 'rgba(0, 240, 255, 0.4)';
      ctx.font = '8px monospace';
      ctx.fillText(`SYS.STATUS: ${isAiSpeaking ? 'TRANSMITTING' : isMicListening ? 'RECEIVING' : 'STANDBY'}`, 15, 25);
      ctx.fillText(`SYNC: 100%`, width - 85, 25);
      ctx.fillText(`HZ_REF: 24.00K`, 15, height - 15);
      ctx.fillText(`MATRIX: AURORA-//${lang.toUpperCase()}`, width - 110, height - 15);

      animId = requestAnimationFrame(render);
    };

    // Resize handler
    const resizeCanvas = () => {
      canvas.width = canvas.parentElement?.clientWidth || 400;
      canvas.height = canvas.parentElement?.clientHeight || 200;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [isAiSpeaking, isMicListening, isUserSpeaking, lang]);

  return (
    <div className="relative flex flex-col items-center bg-slate-900/40 rounded-2xl border border-neon-blue/15 p-4 shadow-xl backdrop-blur-md overflow-hidden" id="voice-vis-container">
      {/* Absolute top holographic rail */}
      <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-right from-transparent via-neon-blue/40 to-transparent"></div>
      
      {/* Title */}
      <div className="flex items-center gap-2 mb-3 w-full justify-between">
        <div className="flex items-center gap-1.5 text-xs font-display tracking-widest text-neon-blue font-bold">
          <Sparkles className="w-3.5 h-3.5 animate-pulse" />
          <span>NEURAL SCAN & VOICE FIELD</span>
        </div>
        <div className="flex items-center gap-1">
          <span className={`w-2 h-2 rounded-full ${isAiSpeaking ? 'bg-neon-pink animate-ping' : isMicListening ? 'bg-neon-cyan animate-ping' : 'bg-neon-blue/30'}`} />
          <span className="text-[10px] font-mono text-slate-400">
            {isAiSpeaking ? (lang === 'fr' ? 'AURORA PARLE' : 'AURORA SPEAKING') : isMicListening ? (lang === 'fr' ? 'ÉCOUTE EN COURS' : 'LISTENING') : 'IDLE'}
          </span>
        </div>
      </div>

      {/* Futuristic Canvas */}
      <div className="w-full h-36 bg-slate-950/75 rounded-lg border border-slate-800 relative flex items-center justify-center">
        <canvas ref={canvasRef} className="w-full h-full block rounded-lg" id="aurora-waveform-canvas" />
        
        {/* Holographic central core */}
        <div className={`absolute w-12 h-12 rounded-full border border-neon-blue/30 flex items-center justify-center backdrop-blur-sm transition-all duration-300 ${isAiSpeaking ? 'scale-110 border-neon-pink/40 bg-neon-pink/5 shadow-2xl shadow-neon-pink/10' : isMicListening ? 'scale-115 border-neon-cyan/40 bg-neon-cyan/5 shadow-2xl shadow-neon-cyan/10' : 'bg-slate-900/40'}`}>
          <div className="text-[10px] uppercase font-display select-none font-bold text-transparent bg-clip-text bg-gradient-to-b from-neon-blue to-white tracking-widest">
            {isAiSpeaking ? 'AI' : isMicListening ? 'MIC' : 'OFF'}
          </div>
        </div>
      </div>

      {/* Mic Trigger Controls */}
      <div className="w-full mt-4 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex flex-col">
          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">INTERFACE TRANSCRIBER</span>
          <span className="text-xs text-slate-300 font-medium font-sans">
            {isMicListening 
              ? (lang === 'fr' ? 'Dites votre question maintenant...' : 'Ask your question now...') 
              : (lang === 'fr' ? 'Parlez avec le bouton Mic' : 'Speak with Mic button')}
          </span>
        </div>

        <button
          onClick={toggleMic}
          id="mic-toggle-btn"
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 font-display text-xs font-bold border cursor-pointer select-none shadow-md ${isMicListening ? 'bg-gradient-to-r from-neon-cyan to-neon-blue text-slate-950 border-white hover:scale-105 shadow-neon-cyan/20' : 'bg-slate-950/65 text-neon-blue border-neon-blue/30 hover:border-neon-blue/70 hover:bg-neon-blue/5'}`}
        >
          {isMicListening ? (
            <>
              <Mic className="w-4 h-4 animate-bounce" />
              <span>{lang === 'fr' ? 'ÉCOUTE...' : 'LISTENING...'}</span>
            </>
          ) : (
            <>
              <MicOff className="w-4 h-4" />
              <span>{lang === 'fr' ? 'ACTIVER MICRO' : 'ACTIVATE MIC'}</span>
            </>
          )}
        </button>
      </div>

      {/* Speech Error Banner if any */}
      {speechError && (
        <div className="w-full mt-2 py-1 px-3 bg-red-950/40 border border-red-500/30 rounded-lg text-center" id="voice-error-log">
          <span className="text-[10px] font-mono text-red-400 font-medium">[{speechError.toUpperCase()}]</span>
        </div>
      )}
    </div>
  );
}
