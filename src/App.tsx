import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Volume2, 
  VolumeX, 
  Languages, 
  Download, 
  Sparkles, 
  ExternalLink, 
  Briefcase, 
  GraduationCap, 
  Award, 
  Mail, 
  Phone, 
  Linkedin, 
  MapPin, 
  User, 
  Cpu, 
  Layers, 
  Loader2,
  ChevronRight,
  Clipboard,
  Check,
  Terminal,
  Clock,
  Zap,
  Grid
} from 'lucide-react';
import { resumeData } from './data';
import { Message } from './types';
import VoiceVisualizer from './components/VoiceVisualizer';

export default function App() {
  const [lang, setLang] = useState<'en' | 'fr'>('en');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "I AM AURORE'S ASSISTANT, HOW CAN I HELP YOU ?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [currentView, setCurrentView] = useState<'experience' | 'skills' | 'education' | 'profile'>('experience');
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  const [latency, setLatency] = useState(24);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  
  // Audio playback tracking
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  // Auto-scroll for terminal messages
  const messageEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAiLoading]);

  // Keep digital clock updated
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Soft random jitter on simulation latency to look live and advanced
  useEffect(() => {
    const interval = setInterval(() => {
      setLatency(prev => Math.max(16, Math.min(45, prev + (Math.random() > 0.5 ? 2 : -2))));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Update starting message if language changes manually (and no active chat has begun yet)
  useEffect(() => {
    if (messages.length === 1 && messages[0].id === 'welcome') {
      setMessages([
        {
          id: 'welcome',
          role: 'model',
          text: lang === 'en' 
            ? "I AM AURORE'S ASSISTANT, HOW CAN I HELP YOU ?" 
            : "JE SUIS L'ASSISTANTE D'AURORE, COMMENT PUIS-JE VOUS AIDER ?",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  }, [lang]);

  // Handle Clipboard Copy
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Sound Synth Generator (Web Speech Fallback) to guarantee vocal feedback if server key is absent or fails
  const playWebSpeechFallback = (textToSpeak: string, languageCode: 'en' | 'fr') => {
    if (!('speechSynthesis' in window)) return;
    
    // Stop ongoing speech
    window.speechSynthesis.cancel();

    // Clean markdown for standard speech engine
    const cleanText = textToSpeak.replace(/[*#`_\-]/g, '');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = languageCode === 'fr' ? 'fr-FR' : 'en-US';
    
    // Pick compatible premium voice if possible
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith(languageCode) && (v.name.includes('Google') || v.name.includes('Natural')));
    if (voice) {
      utterance.voice = voice;
    }
    
    utterance.rate = 1.05;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      setIsAiSpeaking(true);
    };
    utterance.onend = () => {
      setIsAiSpeaking(false);
    };
    utterance.onerror = () => {
      setIsAiSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  // Play Speech Engine (Calls server /api/tts or fails back to client speechSynthesis)
  const speakMessage = async (voiceText: string) => {
    // Stop existing audio
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }

    try {
      setIsAiSpeaking(true);
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: voiceText,
          lang: lang
        })
      });

      if (!res.ok) {
        throw new Error("TTS server error");
      }

      const data = await res.json();
      if (data.audio) {
        const audioUrl = `data:audio/mp3;base64,${data.audio}`;
        const audio = new Audio(audioUrl);
        currentAudioRef.current = audio;
        
        audio.onended = () => {
          setIsAiSpeaking(false);
          currentAudioRef.current = null;
        };
        audio.onerror = () => {
          // Fallback to web speech
          playWebSpeechFallback(voiceText, lang);
        };
        audio.play().catch(() => {
          playWebSpeechFallback(voiceText, lang);
        });
      } else {
        playWebSpeechFallback(voiceText, lang);
      }
    } catch (e) {
      console.warn("Using browser SpeechSynthesis fallback:", e);
      playWebSpeechFallback(voiceText, lang);
    }
  };

  // Stop AI Vocal output
  const stopVoiceOutput = () => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsAiSpeaking(false);
  };

  // Send message flow
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isAiLoading) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsAiLoading(true);
    stopVoiceOutput();

    try {
      const chatPayload = [...messages, userMsg].map(m => ({
        role: m.role,
        text: m.text
      }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: chatPayload,
          userLanguage: lang
        })
      });

      if (!response.ok) {
        throw new Error("Chat api response error");
      }

      const chatData = await response.json();
      const aiReply = chatData.text || (lang === 'fr' 
        ? "Désolé, j'ai rencontré une anomalie réseau." 
        : "Communication gateway timeout. Please retry.");

      const aiMsg: Message = {
        id: `ai-${Date.now()}`,
        role: 'model',
        text: aiReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiMsg]);
      setIsAiLoading(false);

      // Trigger automatic high-fidelity speech synthesis
      speakMessage(aiReply);

    } catch (error) {
      console.error("Chat error:", error);
      
      // Intelligent Offline responses so the app is 100% resilient
      let fallbackText = "";
      const queryLower = text.toLowerCase();
      
      if (lang === 'fr') {
        if (queryLower.includes('pourquoi') || queryLower.includes('embaucher') || queryLower.includes('recruter')) {
          fallbackText = "[UPLINK LOCAL] Aurore est passionnée, rigoureuse et polyvalente. Son expérience chez Biologique Recherche, L'Oréal et Byredo démontre son expertise solide en développement et études marketing de dermo-cosmétiques. Elle est prête pour un CDI en septembre 2026 à Paris.";
        } else if (queryLower.includes('loreal') || queryLower.includes('l\'oréal')) {
          fallbackText = "[UPLINK LOCAL] Chez L'Oréal Professional (2023-2024), Aurore a piloté des études consommateurs quantitatives et qualitatives, conduit des interviews individuelles, validé des claims marketing et créé la newsletter mensuelle d'insights.";
        } else if (queryLower.includes('biologique') || queryLower.includes('recherche')) {
          fallbackText = "[UPLINK LOCAL] Chez Biologique Recherche (2024-2025), elle a géré l'innovation et la rénovation produit, coordonné la R&D/conception, et optimisé le portefeuille de soins de la peau premium.";
        } else if (queryLower.includes('byredo') || queryLower.includes('puig')) {
          fallbackText = "[UPLINK LOCAL] En stage chez Byredo (2024), elle a soutenu le développement de maquillage (teint, yeux, lèvres) et orchestré les benchmarks concurrentiels de luxe.";
        } else if (queryLower.includes('competence') || queryLower.includes('skills') || queryLower.includes('outils')) {
          fallbackText = "[UPLINK LOCAL] Elle maîtrise des outils d'études (Talkwalker, Ratings & Reviews, Brand Intex), la suite Adobe, Canva, Notion et Trello. Elle parle français, anglais, vietnamien, et apprend le chinois.";
        } else {
          fallbackText = `[UPLINK HOLOGRAPHIQUE] Merci pour votre requête de synapse. Aurore recherche un poste de Chef de Produit Innovation Marketing d'ici Septembre 2026. Je me ferai un plaisir de vous renseigner sur son parcours chez Biologique Recherche, L'Oréal ou Byredo !`;
        }
      } else {
        if (queryLower.includes('why') || queryLower.includes('hire') || queryLower.includes('recruit')) {
          fallbackText = "[LOCAL UPLINK] Aurore is scientifically driven, creative, and highly organized. Having worked at skin and beauty pioneers like Biologique Recherche, L'Oréal, and Byredo, she brings immediately actionable dermo-cosmetic production expertise. She is fully available starting September 2026.";
        } else if (queryLower.includes('loreal') || queryLower.includes('l\'oreal')) {
          fallbackText = "[LOCAL UPLINK] At L'Oréal Professional, she was a Consumer Insights Apprentice orchestrating qualitative and quantitative panels, validating brand concepts, and curating the internal trend newsletter 'Hair's the Thing...'.";
        } else if (queryLower.includes('biologique') || queryLower.includes('recherche')) {
          fallbackText = "[LOCAL UPLINK] As Product Development Apprentice at Biologique Recherche, she coordinated multi-department pipelines (R&D, regulatory, packaging) to steer premium skincare lines from development to production.";
        } else if (queryLower.includes('byredo') || queryLower.includes('puig')) {
          fallbackText = "[LOCAL UPLINK] At Byredo, she helped formulate and coordinate make-up line concepts (face, lip, eyes) while performing competitor audits and analyzing price positionings.";
        } else if (queryLower.includes('skills') || queryLower.includes('hard skills') || queryLower.includes('software')) {
          fallbackText = "[LOCAL UPLINK] Aurore is proficient in advanced tools like Ratings & Reviews, Talkwalker, Adobe Suite, Notion, and Canva. She is fluent in English, French, and Vietnamese, and currently mastering Mandarin Chinese.";
        } else {
          fallbackText = `[HOLOGRAPHIC GATEWAY] Connection mode secure. Aurore is seeking a Junior Product Innovation Marketing contract starting September 2026. Ask me about her education, soft/hard skills, or skincare development projects!`;
        }
      }

      setTimeout(() => {
        const aiMsg: Message = {
          id: `ai-offline-${Date.now()}`,
          role: 'model',
          text: fallbackText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, aiMsg]);
        setIsAiLoading(false);
        speakMessage(fallbackText);
      }, 800);
    }
  };

  // Pre-configured questions for swift user experience
  const suggestedQueries = lang === 'en' ? [
    { label: "Why hire Aurore?", text: "Why should a cosmetics company hire Aurore? What makes her unique?" },
    { label: "Her L'Oréal Work", text: "Tell me about Aurore's apprenticeship experience at L'Oréal Professional." },
    { label: "Skincare Passion", text: "What drives Aurore's passion for the skincare and dermo-cosmetic field?" },
    { label: "Biologique Recherche Accomplishments", text: "What did Aurore achieve during her product development role at Biologique Recherche?" },
  ] : [
    { label: "Pourquoi l'embaucher ?", text: "Pourquoi devrions-nous recruter Aurore ? Quels sont ses points forts ?" },
    { label: "Son travail chez L'Oréal", text: "Décris-moi l'expérience d'Aurore au sein des équipes L'Oréal Professional." },
    { label: "Passion Cosmétique", text: "D'où vient la passion d'Aurore pour l'industrie cosmétique et de soin ?" },
    { label: "Réalisations Biologique Recherche", text: "Quels projets Aurore a-t-elle menés chez Biologique Recherche ?" }
  ];

  return (
    <div className="min-h-screen bg-[#05050A] text-white font-sans scanline-effect hologram-grid flex flex-col justify-between p-4 md:p-8 relative selection:bg-neon-pink selection:text-black overflow-x-hidden md:h-screen" id="app-root-container">
      
      {/* Laser Gradient Accent borders top and bottom */}
      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-neon-blue via-transparent to-neon-pink z-50"></div>
      
      {/* Background radial core light glow to build high-end bento atmosphere */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-[90%] md:w-[60%] h-[300px] bg-neon-blue/5 blur-[120px] rounded-full pointer-events-none z-0"></div>

      {/* HEADER SECTION - Extracted with precise Bold Typography telemetry */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-900 pb-4 mb-4 gap-4 z-10 w-full" id="global-header">
        <div className="flex flex-col">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[9px] tracking-[0.43em] text-[#00F0FF] font-black uppercase inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-neon-blue animate-pulse"></span>
              CORE SYNC ACTIVE
            </span>
          </div>
          <h1 className="text-3xl font-black italic tracking-tighter uppercase leading-none text-white flex items-center gap-2">
            BE MY AURORA
          </h1>
        </div>

        {/* System Telemetry panel */}
        <div className="flex items-center gap-4 flex-wrap text-xs md:text-sm">
          <div className="flex gap-4 border border-slate-800 bg-slate-950/70 p-2 rounded-lg font-mono">
            <div className="flex flex-col items-start px-2">
              <span className="text-[9px] text-[#FF00E5] uppercase font-bold tracking-wider">LATENCY</span>
              <span className="text-[11px] text-white/90">{latency}ms</span>
            </div>
            <div className="flex flex-col items-start px-2 border-l border-slate-800">
              <span className="text-[9px] text-neon-blue uppercase font-bold tracking-wider">CHIPS</span>
              <span className="text-[11px] text-white/90">GEMINI-3.5-FLASH</span>
            </div>
            <div className="flex flex-col items-start px-2 border-l border-slate-800">
              <span className="text-[9px] text-neon-cyan uppercase font-bold tracking-wider">TIME UTC</span>
              <span className="text-[11px] text-white/90">{currentTime}</span>
            </div>
          </div>

          {/* Bilingual Toggle Button */}
          <button
            onClick={() => setLang(prev => prev === 'en' ? 'fr' : 'en')}
            id="lang-toggle-btn"
            className="px-4 py-2 border border-[#00F0FF] text-[#00F0FF] text-xs font-bold uppercase tracking-widest cursor-pointer hover:bg-[#00F0FF] hover:text-black transition-all duration-300 rounded-lg flex items-center gap-1.5 shadow-[0_0_10px_rgba(0,240,255,0.1)] hover:shadow-[0_0_15px_rgba(0,240,255,0.3)] bg-transparent font-display select-none"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'SWITCH TO FR' : 'PASSAGE EN EN'}</span>
          </button>
        </div>
      </header>

      {/* MAIN VIEW: Split Pane Bento Layout */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1 min-h-0 z-10 w-full" id="main-deck-grid">
        
        {/* LEFT COLUMN: The AI Neural Core (Interactive terminal, speech scanner + visualizer) */}
        <section className="lg:col-span-5 flex flex-col gap-4 overflow-hidden h-full" id="neural-core-pane">
          
          {/* Aesthetic Greeting Box matching Bold Typography Title Instructions */}
          <div className="bg-slate-950/70 p-6 rounded-2xl border border-slate-800 flex flex-col justify-center text-center relative overflow-hidden" id="bold-greeting-box">
            <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-neon-pink/10 to-transparent pointer-events-none rounded-bl-3xl"></div>
            <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-[0.85] uppercase">
              {lang === 'en' ? (
                <>
                  I AM AURORE'S<br/>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00F0FF] to-[#FF00E5] shadow-sm">
                    ASSISTANT
                  </span>
                </>
              ) : (
                <>
                  JE SUIS L'ASSISTANTE<br/>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00F0FF] to-[#FF00E5]">
                    D'AURORE
                  </span>
                </>
              )}
            </h2>
            <p className="text-xs font-light tracking-[0.25em] text-slate-400 uppercase mt-2">
              {lang === 'en' ? "JE SUIS L'ASSISTANTE D'AURORE" : "I AM AURORE'S ASSISTANT"}
            </p>
          </div>

          {/* Canvas-powered holographic Audio Waveform Scanner */}
          <VoiceVisualizer 
            isAiSpeaking={isAiSpeaking}
            isUserSpeaking={isAiLoading}
            lang={lang}
            onSpeechRecognized={(speechResult) => {
              handleSendMessage(speechResult);
            }}
          />

          {/* Futuristic Message Terminal Log */}
          <div className="flex-1 min-h-[220px] max-h-[380px] lg:max-h-none bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4 flex flex-col overflow-hidden relative" id="neural-dialogues-terminal">
            {/* Corner bracket styling */}
            <div className="absolute top-2 left-2 text-[10px] text-slate-600 font-mono select-none">// STREAMING DIALOGUE</div>
            <div className="absolute top-2 right-2 text-[9px] text-[#FF00E5] font-mono font-bold uppercase select-none flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-neon-pink"></span>
              LIVE AUDIO DECK
            </div>

            {/* Message Bubble Scroller */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-3 mt-4 text-xs scrollbar-none" id="messages-scroller">
              {messages.map((m) => (
                <div 
                  key={m.id} 
                  className={`flex flex-col w-full ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 mb-0.5 px-1.5">
                    <span className={`text-[9px] font-mono uppercase tracking-wider ${m.role === 'user' ? 'text-neon-cyan' : 'text-neon-pink font-bold'}`}>
                      {m.role === 'user' ? (lang === 'fr' ? 'RECRUTEUR // VISITEUR' : 'RECRUITER // GUEST') : 'AURORA AI'}
                    </span>
                    <span className="text-[9px] text-slate-500 font-mono">{m.timestamp}</span>
                  </div>

                  <div className={`p-3 rounded-xl max-w-[90%] border break-words ${
                    m.role === 'user' 
                      ? 'bg-slate-900 border-neon-blue/30 text-neon-blue font-mono text-right' 
                      : 'bg-slate-950/90 border-slate-800 text-slate-100 font-sans'
                  } relative group`}>

                    {/* Copy text icon or Volume trigger */}
                    {m.role === 'model' && (
                      <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => speakMessage(m.text)}
                          title="Replay Voice Synth"
                          className="p-1 hover:bg-slate-800 text-neon-blue rounded cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                  </div>
                </div>
              ))}

              {isAiLoading && (
                <div className="flex items-center gap-2 text-slate-400 font-mono text-[10px] pl-2 py-2" id="ai-typing-indicator">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-neon-pink" />
                  <span>SYNAPTIC COMPILING IN PROGRESS...</span>
                </div>
              )}
              <div ref={messageEndRef} />
            </div>

            {/* AI Voice ongoing audio player widget */}
            {isAiSpeaking && (
              <div className="mt-2 py-1.5 px-3 bg-neon-pink/10 border border-neon-pink/30 rounded-lg flex items-center justify-between text-[11px]" id="voice-banner-widget">
                <div className="flex items-center gap-2 text-neon-pink">
                  <Volume2 className="w-4 h-4 animate-pulse" />
                  <span className="font-mono">AURORA EN DIRECT (AUDIO FEED ON)</span>
                </div>
                <button 
                  onClick={stopVoiceOutput}
                  className="px-2 py-0.5 bg-neon-pink text-slate-950 rounded text-[9px] font-bold font-display cursor-pointer"
                >
                  {lang === 'fr' ? 'COUPER LE SON' : 'MUTE AUDIO'}
                </button>
              </div>
            )}

            {/* Command Input field */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(inputText);
              }}
              className="mt-3 flex gap-2 border-t border-slate-900 pt-3"
              id="terminal-input-form"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={lang === 'fr' ? 'Demandez à Aurora : "Pourquoi t\'embaucher ?"...' : 'Ask Aurora: "Why should I hire you?"...'}
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-neon-pink focus:outline-none rounded-xl px-3 py-2 text-xs md:text-sm text-slate-100 placeholder-slate-600 transition-colors font-mono"
                id="query-input-field"
              />
              <button
                type="submit"
                id="send-text-btn"
                disabled={!inputText.trim() || isAiLoading}
                className="p-2.5 bg-gradient-to-r from-neon-pink to-neon-purple text-white rounded-xl shadow-md hover:scale-105 transition-transform disabled:opacity-40 disabled:scale-100 cursor-pointer flex items-center justify-center"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Quick presets injectors matrix (Bento boxes) */}
          <div className="flex flex-col gap-1.5" id="presets-container">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest px-1">QUICK INJECT PROTOCOLS (PRE-FLIGHT)</span>
            <div className="grid grid-cols-2 gap-2">
              {suggestedQueries.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(q.text)}
                  className="text-left p-2.5 bg-slate-950/50 hover:bg-neon-blue/5 border border-slate-800 hover:border-neon-blue/40 rounded-xl transition-all duration-300 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer select-none group"
                >
                  <div className="flex items-center justify-between">
                    <span className="truncate pr-1">{q.label}</span>
                    <ChevronRight className="w-3 h-3 text-neon-blue/60 group-hover:translate-x-1 transition-transform shrink-0" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Interactive Futuristic HUD Resume Explorer */}
        <section className="lg:col-span-7 bg-slate-950/40 rounded-3xl border border-slate-800 p-6 flex flex-col overflow-hidden h-full relative" id="hologram-resume-browser">
          
          {/* Futuristic matrix corners */}
          <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-neon-blue/5 to-transparent pointer-events-none rounded-tr-3xl"></div>
          
          {/* Navigation Tab headers (Extreme bold design) */}
          <div className="flex items-center border-b border-slate-900 pb-4 mb-5 justify-between flex-wrap gap-3" id="resume-navigation">
            <div className="flex bg-slate-950/80 rounded-xl p-1.5 border border-slate-800 flex-wrap gap-1">
              {[
                { key: 'experience', labelEn: 'EXPERIENCES', labelFr: 'PARCOURS' },
                { key: 'skills', labelEn: 'SKILLS & TECH', labelFr: 'NEURO-COMPÉTENCES' },
                { key: 'education', labelEn: 'ACADEMIC', labelFr: 'FORMATION' },
                { key: 'profile', labelEn: 'DNA PROFILE', labelFr: 'PROFIL DE BASE' }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setCurrentView(tab.key as any)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-display font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer select-none ${currentView === tab.key ? 'bg-gradient-to-r from-[#00F0FF] to-neon-purple text-black font-black shadow-[0_0_12px_rgba(0,240,255,0.25)]' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
                >
                  {lang === 'en' ? tab.labelEn : tab.labelFr}
                </button>
              ))}
            </div>

            {/* Quick action buttons: real print & download simulations */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                id="print-resume-btn"
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-slate-500 rounded-lg text-[10px] font-mono text-slate-300 font-bold uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer select-none"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PDF DECK</span>
              </button>
            </div>
          </div>

          {/* ACTIVE SCREEN CONTENT DISPLAY */}
          <div className="flex-1 overflow-y-auto pr-2 scrollbar-none" id="resume-content-scroller">
            
            {/* VIEW 1: PATHWAY EXPERIENCE TIMELINE */}
            {currentView === 'experience' && (
              <div className="space-y-6" id="view-experience">
                <div className="flex items-center gap-2 mb-2">
                  <Briefcase className="w-4 h-4 text-neon-blue" />
                  <h3 className="text-sm font-display tracking-[0.2em] text-neon-blue font-bold uppercase">
                    {lang === 'en' ? "CHRONOLOGICAL CADENCE (EXPERIENCES)" : "CONDUITE DE PROJETS (EXPÉRIENCES)"}
                  </h3>
                </div>

                <div className="relative border-l border-slate-800 ml-3 pl-6 space-y-6">
                  {resumeData.experiences.map((exp, idx) => (
                    <div key={idx} className="relative group" id={`exp-block-${idx}`}>
                      {/* Interactive chronogram node indicator */}
                      <div className="absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full bg-slate-950 border border-neon-blue group-hover:border-neon-pink group-hover:bg-neon-pink transition-colors z-20 shadow-[0_0_8px_rgba(0,240,255,0.4)]"></div>
                      
                      <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/60 group-hover:border-neon-blue/20 transition-colors">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-1 mb-2">
                          <h4 className="text-sm font-extrabold tracking-tight uppercase text-white group-hover:text-neon-blue transition-colors">
                            {lang === 'en' ? exp.role : exp.roleFr}
                          </h4>
                          <span className="text-[10px] font-mono text-neon-pink font-semibold bg-neon-pink/10 border border-neon-pink/15 px-2 py-0.5 rounded-md self-start md:self-auto uppercase">
                            {exp.period}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono mb-3">
                          <span className="text-white font-bold">{exp.company}</span>
                          <span>|</span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-500" />
                            {exp.location}
                          </span>
                        </div>

                        <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed font-sans">
                          {(lang === 'en' ? exp.bullets : exp.bulletsFr).map((bullet, z) => (
                            <li key={z} className="flex items-start gap-2">
                              <span className="text-neon-blue/80 font-mono mt-0.5 shrink-0">►</span>
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* VIEW 2: HARD AND SOFT SKILLS Bento Grid */}
            {currentView === 'skills' && (
              <div className="space-y-6" id="view-skills">
                
                {/* Section title (Hard) */}
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#00F0FF]" />
                  <h3 className="text-sm font-display tracking-[0.2em] text-[#00F0FF] font-bold uppercase">
                    {lang === 'en' ? "RESEARCH & DIGITAL EXPERTISE (HARD SKILLS)" : "OUTILS & EXPERTISES APPLIQUÉES (HARD)"}
                  </h3>
                </div>

                {/* Hard Skills Matrix */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="hard-skills-grid">
                  {resumeData.hardSkills.map((skill, idx) => (
                    <div key={idx} className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/60 relative overflow-hidden" id={`hard-skill-${idx}`}>
                      <div className="absolute top-0 right-0 w-8 h-8 bg-gradient-to-bl from-neon-blue/5 to-transparent pointer-events-none"></div>
                      <h4 className="text-[11px] font-mono text-slate-400 uppercase tracking-widest border-b border-slate-900 pb-2 mb-3 font-semibold">
                        {lang === 'en' ? skill.category : skill.categoryFr}
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {skill.items.map((item, itemIdx) => (
                          <span key={itemIdx} className="text-[11px] bg-slate-900 text-neon-blue border border-neon-blue/15 px-2 py-1 rounded-md font-sans">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Section Title (Soft) */}
                <div className="flex items-center gap-2 pt-2">
                  <Layers className="w-4 h-4 text-neon-pink" />
                  <h3 className="text-sm font-display tracking-[0.2em] text-[#FF00E5] font-bold uppercase">
                    {lang === 'en' ? "SYNAPE ADAPTABILITY (SOFT SKILLS)" : "SYNERGIE COMPORTEMENTALE (SOFT)"}
                  </h3>
                </div>

                {/* Soft Skills Display in Bento Rows */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3" id="soft-skills-grid">
                  {resumeData.softSkills.map((soft, idx) => (
                    <div 
                      key={idx} 
                      className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/60 flex items-center justify-between text-xs font-sans text-slate-200 group hover:border-[#FF00E5]/20 hover:bg-[#FF00E5]/5 transition-all"
                      id={`soft-skill-${idx}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-neon-pink shadow-[0_0_8px_#FF00E5] group-hover:scale-125 transition-transform" />
                        <span className="font-semibold tracking-wide">{lang === 'en' ? soft.name : soft.nameFr}</span>
                      </div>
                      <span className="text-[9px] font-mono text-slate-500 font-bold tracking-widest uppercase">STABLE</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* VIEW 3: INSTRUCTION ACADEMIC AND LANGUAGES */}
            {currentView === 'education' && (
              <div className="space-y-6" id="view-education">
                
                {/* Core Education */}
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-neon-blue" />
                  <h3 className="text-sm font-display tracking-[0.2em] text-neon-blue font-bold uppercase">
                    {lang === 'en' ? "CURRICULUM NODES (EDUCATION)" : "SYLLABUS & DIPLÔMES (FORMATION)"}
                  </h3>
                </div>

                <div className="space-y-4" id="education-blocks">
                  {resumeData.education.map((edu, idx) => (
                    <div key={idx} className="bg-slate-950/60 p-4.5 rounded-xl border border-slate-800 hover:border-neon-blue/20 transition-all font-sans" id={`edu-${idx}`}>
                      <div className="flex flex-col md:flex-row md:items-center justify-between mb-2">
                        <h4 className="text-sm font-black tracking-tight text-white uppercase font-display">
                          {lang === 'en' ? edu.degree : edu.degreeFr}
                        </h4>
                        <span className="text-[10px] font-mono text-slate-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded自 self-start md:self-auto">
                          {edu.period}
                        </span>
                      </div>

                      <div className="text-xs text-neon-blue font-mono font-bold mb-3">{edu.institution}</div>

                      <ul className="text-xs text-slate-300 space-y-1">
                        {(lang === 'en' ? edu.bullets : edu.bulletsFr).map((bullet, bIdx) => (
                          <li key={bIdx} className="flex items-start gap-1.5">
                            <span className="text-slate-500">•</span>
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* Languages segment */}
                <div className="flex items-center gap-2 pt-2">
                  <Award className="w-4 h-4 text-neon-pink" />
                  <h3 className="text-sm font-display tracking-[0.2em] text-[#FF00E5] font-bold uppercase">
                    {lang === 'en' ? "SYNAPTIC LANGUAGE PROTOCOLS" : "PROTOCOLES DE TRADUCTION BILINGUE"}
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3" id="languages-grid">
                  {resumeData.languages.map((lng, idx) => (
                    <div key={idx} className="bg-slate-950/50 p-3 rounded-lg border border-slate-800 flex items-center justify-between font-sans text-xs text-slate-300" id={`lang-card-${idx}`}>
                      <div className="flex flex-col">
                        <span className="font-bold text-white text-xs">{lang === 'en' ? lng.name : lng.nameFr}</span>
                        <span className="text-[10px] font-mono text-slate-500">{lang === 'en' ? lng.level : lng.levelFr}</span>
                      </div>
                      <span className="text-[9px] font-mono text-neon-pink bg-neon-pink/5 border border-neon-pink/15 px-1.5 py-0.5 rounded uppercase">
                        {lng.level === 'Native' ? 'NATIVE_CORE' : 'LOADED_MODULE'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* VIEW 4: BASIC DNA PROFILE & INTERACTIVE CONTACT PORT */}
            {currentView === 'profile' && (
              <div className="space-y-6 font-sans" id="view-profile">
                
                {/* Personal Intro Box */}
                <div className="bg-slate-950/70 p-5 rounded-xl border border-slate-800 relative overflow-hidden" id="about-intro-deck">
                  <div className="absolute top-0 right-0 w-12 h-12 bg-gradient-to-bl from-neon-blue/10 to-transparent pointer-events-none"></div>
                  <div className="flex items-center gap-2.5 mb-3">
                    <User className="w-4 h-4 text-neon-blue" />
                    <h4 className="text-xs font-mono text-neon-blue uppercase tracking-widest font-bold">DNA OVERVIEW PROFILE</h4>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed" id="profile-text-paragraph">
                    {lang === 'en' ? resumeData.profile : resumeData.profileFr}
                  </p>
                </div>

                {/* Structural Contact Portals */}
                <div className="space-y-3" id="contact-deck-ports">
                  <h4 className="text-xs font-display tracking-widest text-[#FF00E5] font-bold uppercase mb-2">TELECOMMUNICATION PORTALS</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    
                    {/* Mail Gate */}
                    <div 
                      onClick={() => copyToClipboard(resumeData.contact.email, 'email')}
                      className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 hover:border-neon-blue/30 cursor-pointer transition-all flex items-center justify-between select-none group"
                      id="contact-mail-port"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-neon-blue/5 flex items-center justify-center border border-neon-blue/10 text-neon-blue group-hover:scale-105 transition-transform shrink-0">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[9px] font-mono text-slate-500 uppercase">SECURE EMAIL PROTOCOL</span>
                          <span className="text-xs font-semibold text-white/90 truncate pr-1">{resumeData.contact.email}</span>
                        </div>
                      </div>
                      <div className="text-slate-500 group-hover:text-neon-blue transition-colors pl-1 shrink-0">
                        {copiedField === 'email' ? <Check className="w-3.5 h-3.5 text-neon-cyan" /> : <Clipboard className="w-3.5 h-3.5" />}
                      </div>
                    </div>

                    {/* Phone Gate */}
                    <div 
                      onClick={() => copyToClipboard(resumeData.contact.phone, 'phone')}
                      className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 hover:border-neon-blue/30 cursor-pointer transition-all flex items-center justify-between select-none group"
                      id="contact-phone-port"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-neon-pink/5 flex items-center justify-center border border-neon-pink/10 text-neon-pink group-hover:scale-105 transition-transform shrink-0">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[9px] font-mono text-slate-500 uppercase">MOBILE FREQUENCY COMM</span>
                          <span className="text-xs font-semibold text-white/90 truncate pr-1">{resumeData.contact.phone}</span>
                        </div>
                      </div>
                      <div className="text-slate-500 group-hover:text-neon-pink transition-colors pl-1 shrink-0">
                        {copiedField === 'phone' ? <Check className="w-3.5 h-3.5 text-neon-cyan" /> : <Clipboard className="w-3.5 h-3.5" />}
                      </div>
                    </div>

                    {/* LinkedIn Gate */}
                    <a 
                      href="https://www.linkedin.com/in/aurore-dang-vu/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 hover:border-neon-blue/30 cursor-pointer transition-all flex items-center justify-between select-none group no-underline"
                      id="contact-linkedin-port"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/5 flex items-center justify-center border border-blue-500/25 text-blue-400 group-hover:scale-105 transition-transform shrink-0">
                          <Linkedin className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[9px] font-mono text-slate-500 uppercase">EXTERNAL LINKEDIN MATRIX</span>
                          <span className="text-xs font-semibold text-white/90 hover:text-white flex items-center gap-1">
                            {resumeData.contact.linkedin}
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:translate-x-1 transition-transform" />
                    </a>

                    {/* Address Node Gate */}
                    <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between select-none" id="contact-location-port">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-purple-500/5 flex items-center justify-center border border-purple-500/10 text-purple-400 shrink-0">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[9px] font-mono text-slate-500 uppercase">LOCAL GEOGRAPHY SEGMENT</span>
                          <span className="text-xs font-semibold text-white/90">{resumeData.contact.location}</span>
                        </div>
                      </div>
                      <span className="text-[9px] text-slate-500 font-mono font-bold uppercase shrink-0">READY</span>
                    </div>

                  </div>
                </div>

                {/* Skincare Innovation Statement */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-neon-blue/5 to-neon-pink/5 border border-slate-800/80" id="skincare-science-statement">
                  <div className="flex items-center gap-1.5 mb-1 text-neon-blue font-mono text-[9px] font-bold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                    INNOVATION PROTOCOL DECLARED
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed italic">
                    "Driven by skincare formulation excellence, dermo-cosmetic scientific insights, and premium consumer luxury brand communication."
                  </p>
                </div>

              </div>
            )}

          </div>

          {/* Quick HUD statistics info in the bottom wrapper */}
          <div className="mt-5 border-t border-slate-900 pt-3 flex items-center justify-between text-[11px] font-mono text-slate-500" id="resume-telemetry-footer-status">
            <span className="uppercase">STATUS: {lang === 'en' ? 'RECRUIT DECK FULLY LOADED' : 'DECK DE RECRUTEMENT DISPONIBLE'}</span>
            <span className="uppercase text-neon-blue animate-pulse">● READY</span>
          </div>

        </section>

      </main>

      {/* FOOTER - Extracted with precise Bold Typography layout */}
      <footer className="flex flex-col md:flex-row justify-between items-center border-t border-slate-900 pt-6 mt-6 gap-4 z-10 w-full" id="global-footer">
        <div className="flex gap-4">
          <div 
            onClick={() => setCurrentView('profile')}
            className="px-5 py-2 border border-[#00F0FF] text-[#00F0FF] text-[10px] font-bold uppercase tracking-widest cursor-pointer hover:bg-[#00F0FF] hover:text-black transition-colors rounded select-none shadow-[0_0_8px_rgba(0,240,255,0.1)]"
          >
            {lang === 'en' ? 'CONTACT / PROTOCOL' : 'CONTACT / PROTOCOLE'}
          </div>
          <div 
            onClick={() => {
              setMessages([
                {
                  id: 'welcome_reset',
                  role: 'model',
                  text: lang === 'en' 
                    ? "I AM AURORE'S ASSISTANT, HOW CAN I HELP YOU ?" 
                    : "JE SUIS L'ASSISTANTE D'AURORE, COMMENT PUIS-JE VOUS AIDER ?",
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }
              ]);
              stopVoiceOutput();
            }}
            className="px-5 py-2 border border-white/20 text-white text-[10px] font-bold uppercase tracking-widest cursor-pointer hover:border-white hover:bg-white/5 transition-colors rounded select-none"
          >
            {lang === 'en' ? 'RESET GATEWAY' : 'RÉINITIALISER'}
          </div>
        </div>

        <div className="flex flex-col items-center md:items-end">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-2 h-2 rounded-full bg-[#00F0FF] shadow-[0_0_8px_#00F0FF]"></div>
            <span className="text-[9px] tracking-widest opacity-50 uppercase font-mono">Mic Input Level: Optimum</span>
          </div>
          <span className="text-[9px] tracking-[0.3em] font-mono opacity-30 uppercase">X-AURORA-V2 // EN-FR-COSMETICS-CORE</span>
        </div>
      </footer>

    </div>
  );
}
