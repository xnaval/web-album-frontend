/**
 * Component Carousel - Visualitzador de imatges aleatoris
 * 
 * Component que mostra un carousel/slideshow de imatges aleatoris del servidor.
 * Precarga les imatges seguents mentre es mostra l'actual per a una
 * experiencia fluida. Permet pausar/reprendre la presentacio.
 * 
 * Caracteristiques:
 * - Precarrega d'imatges en background
 * - Transicio amb efecte fade
 * - Control de reproduccioo (play/pause)
 * - Opcioo de seleccio d'efecte de transicio
 * - Neteja automatica de blob URLs per alliberar memoria
 * 
 * @component
 * @example
 * <Carousel onClose={() => handleClose()} />
 */
import React, { useEffect, useState, useRef } from 'react';
import { api, CAROUSEL_CONFIG } from '../services/api';
import { X, Play, Pause, Volume2, VolumeX } from 'lucide-react';

/**
 * Tipus de transicions disponibles per al carousel
 * - fade: Desvaneida simple
 * - zoom: Zoom in/out
 * - slide: Deslizament lateral
 * - flip: Gir 3D
 * - rotate: Rotacio
 * - blur: Desenfocament i entrada clara
 */
type TransitionType = 'fade' | 'zoom' | 'slide' | 'flip' | 'rotate' | 'blur';

/**
 * Props del component Carousel
 * @interface CarouselProps
 */
interface CarouselProps {
  /** Callback executat quan l'usuari tanca el carousel */
  onClose: () => void;
}

export const Carousel: React.FC<CarouselProps> = ({ onClose }) => {
  const [currentImageBlob, setCurrentImageBlob] = useState<string | null>(null);
  const [nextImageBlob, setNextImageBlob] = useState<string | null>(null);
  const [currentImagePath, setCurrentImagePath] = useState<string>('');
  const [isPaused, setIsPaused] = useState(false);
  const [transitionStyle, setTransitionStyle] = useState<TransitionType>('fade');
  const [opacity, setOpacity] = useState(1);
  const [randomOffsetX, setRandomOffsetX] = useState(0);
  const [randomOffsetY, setRandomOffsetY] = useState(0);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [musicPath, setMusicPath] = useState<string>('');
  const [isMusicMuted, setIsMusicMuted] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextFetchRef = useRef<boolean>(false);
  const nextImagePathRef = useRef<string>('');
  const audioRef = useRef<HTMLAudioElement>(null);
  
  const transitionTypes: TransitionType[] = ['fade', 'zoom', 'slide', 'flip', 'rotate', 'blur'];
  
  const getRandomTransition = (): TransitionType => {
    const availableTransitions = transitionTypes.filter(t => t !== transitionStyle);
    return availableTransitions[Math.floor(Math.random() * availableTransitions.length)];
  };

  // Generate random offsets between -50% and 50% of screen dimensions
  const generateRandomOffsets = () => {
    const offsetX = Math.round((Math.random() - 0.5) * window.innerWidth);
    const offsetY = Math.round((Math.random() - 0.5) * window.innerHeight);
    setRandomOffsetX(offsetX);
    setRandomOffsetY(offsetY);
  };

  // Function to load the next random image
  const getTransitionStyle = () => {
    const opacity_val = opacity;
    const baseStyle = {
      transition: 'all 1s ease-in-out'
    };
    
    switch(transitionStyle) {
      case 'fade':
        return {
          ...baseStyle,
          opacity: opacity_val,
          transform: 'scale(1) translateX(0px) rotateY(0deg) rotate(0deg)',
          filter: 'blur(0px)'
        };
      case 'zoom':
        return {
          ...baseStyle,
          opacity: opacity_val,
          transform: `scale(${opacity_val === 0 ? 1.2 : 1}) translateX(0px) rotateY(0deg) rotate(0deg)`,
          filter: 'blur(0px)'
        };
      case 'slide':
        return {
          ...baseStyle,
          opacity: opacity_val,
          transform: `scale(1) translateX(${opacity_val === 0 ? randomOffsetX + 'px' : '0px'}) translateY(${opacity_val === 0 ? randomOffsetY + 'px' : '0px'}) rotateY(0deg) rotate(0deg)`,
          filter: 'blur(0px)'
        };
      case 'flip':
        return {
          ...baseStyle,
          opacity: opacity_val,
          transform: `scale(1) translateX(0px) rotateY(${opacity_val === 0 ? 90 : 0}deg) rotate(0deg)`,
          filter: 'blur(0px)'
        };
      case 'rotate':
        return {
          ...baseStyle,
          opacity: opacity_val,
          transform: `scale(${opacity_val}) translateX(0px) rotateY(0deg) rotate(${opacity_val === 0 ? 360 : 0}deg)`,
          filter: 'blur(0px)'
        };
      case 'blur':
        return {
          ...baseStyle,
          opacity: opacity_val,
          transform: 'scale(1) translateX(0px) rotateY(0deg) rotate(0deg)',
          filter: `blur(${opacity_val === 0 ? 20 : 0}px)`
        };
      default:
        return { ...baseStyle, opacity: opacity_val, transform: 'scale(1)', filter: 'blur(0px)' };
    }
  };

  // Function to load the next random image
  const loadNextImage = async () => {
    if (nextFetchRef.current) return;
    nextFetchRef.current = true;
    
    try {
      // Obtenir el path de la imatge aleatòria
      const imagePath = await api.getRandomImagePath();
      nextImagePathRef.current = imagePath; // Guardar per a després
      
      // Generar URL per descarregar la imatge amb mides
      const imageUrl = api.getResizedImageUrl(imagePath, window.innerWidth, window.innerHeight);
      const blobUrl = await api.fetchImageBlob(imageUrl);
      
      setNextImageBlob(blobUrl);
    } catch (error) {
      console.error("Failed to fetch carousel image", error);
      nextFetchRef.current = false;
    }
  };

  // Perform transition
  const transition = () => {
    if (!nextImageBlob) return;

    setOpacity(0);
    generateRandomOffsets();
    
    setTimeout(() => {
      if (currentImageBlob) URL.revokeObjectURL(currentImageBlob);
      setCurrentImageBlob(nextImageBlob);
      // Actualitzar el path de la imatge actual QUAN es mostra
      setCurrentImagePath(nextImagePathRef.current);
      setNextImageBlob(null);
      nextFetchRef.current = false;
      
      setTransitionStyle(getRandomTransition());
      setOpacity(1);
      
      loadNextImage();
    }, CAROUSEL_CONFIG.transitionDuration);
  };

  // Initial load
  useEffect(() => {
    const init = async () => {
       await loadNextImage();
       // Carrega música de fons
       try {
         // Obtenir el path de la música aleatòria
         const musicPathStr = await api.getRandomMusicPath();
         setMusicPath(musicPathStr);
         
         // Generar URL per descarregar la música
         const musicUrlStr = api.getMusicFileUrl(musicPathStr);
         setMusicUrl(musicUrlStr);
       } catch (error) {
         console.error("Failed to load music", error);
       }
       // Manually trigger first swap
       setCurrentImageBlob(prev => {
          if (prev) return prev;
          // If no current image, swap immediately without anim
          return null;
       });
    };
    init();
    
    return () => {
      if (currentImageBlob) URL.revokeObjectURL(currentImageBlob);
      if (nextImageBlob) URL.revokeObjectURL(nextImageBlob);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Monitor "next" blob to trigger transition if it's the first one
  useEffect(() => {
    if (!currentImageBlob && nextImageBlob) {
        setCurrentImageBlob(nextImageBlob);
        setNextImageBlob(null);
        nextFetchRef.current = false;
        loadNextImage();
    }
  }, [nextImageBlob, currentImageBlob]);

  // Function to load next music track
  const loadNextMusic = async () => {
    try {
      // Obtenir el path de la música aleatòria
      const musicPathStr = await api.getRandomMusicPath();
      setMusicPath(musicPathStr);
      
      // Generar URL per descarregar la música
      const musicUrlStr = api.getMusicFileUrl(musicPathStr);
      setMusicUrl(musicUrlStr);
    } catch (error) {
      console.error("Failed to load next music", error);
    }
  };

  // Music ended handler
  const handleMusicEnded = () => {
    loadNextMusic();
  };

  // Interval timer
  useEffect(() => {
    if (isPaused) return;

    timerRef.current = setInterval(() => {
      if (nextImageBlob) {
        transition();
      } else {
        // If next image isn't ready, try loading again
        loadNextImage(); 
      }
    }, CAROUSEL_CONFIG.imageInterval);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextImageBlob, isPaused]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center overflow-hidden">
      {/* Background/Next Image (Preloader) */}
      <div className="absolute inset-0 flex items-center justify-center">
         {/* We don't show the 'next' image, we just keep it in memory. 
             Actually, for a smooth cross-fade, we could put the next image behind the current one. */}
      </div>

      {/* Main Image */}
      {currentImageBlob ? (
        <img
          src={currentImageBlob}
          alt="Carousel"
          className="max-w-full max-h-full object-contain"
          style={{
            ...getTransitionStyle(),
            transformStyle: transitionStyle === 'flip' ? 'preserve-3d' : 'flat',
            perspective: '1000px',
            willChange: 'transform, filter, opacity'
          }}
        />
      ) : (
        <div className="text-white/50 text-xl">Carregant...</div>
      )}

      {/* Controls Overlay */}
      <div className="absolute top-4 right-4 flex space-x-2 z-50">
        <button onClick={onClose} className="p-2 bg-black/50 text-white rounded-full hover:bg-red-500/80 backdrop-blur-sm">
          <X size={24} />
        </button>
      </div>

      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex space-x-6 z-50">
        <button
          onClick={() => setIsPaused(!isPaused)}
          className="p-4 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition shadow-lg border border-white/20"
        >
          {isPaused ? <Play size={32} fill="currentColor" /> : <Pause size={32} fill="currentColor" />}
        </button>
        {musicUrl && (
          <button
            onClick={() => {
              setIsMusicMuted(!isMusicMuted);
              if (audioRef.current) {
                audioRef.current.muted = !isMusicMuted;
              }
            }}
            className="p-4 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition shadow-lg border border-white/20"
          >
            {isMusicMuted ? <VolumeX size={32} /> : <Volume2 size={32} />}
          </button>
        )}
      </div>
      
      {/* Status */}
      <div className="absolute top-4 left-4 text-white/50 text-sm">
         {transitionStyle.toUpperCase()} | {isPaused ? 'PAUSED' : 'PLAYING'}
      </div>

      {/* Current Image Path - Bottom Left */}
      {currentImagePath && (
        <div className="absolute bottom-4 left-4 text-white/70 text-xs bg-black/50 px-3 py-2 rounded backdrop-blur-sm max-w-xs overflow-hidden text-ellipsis">
          <div className="font-semibold text-white/80">📷 Image:</div>
          <div className="break-all">{currentImagePath}</div>
        </div>
      )}

      {/* Current Music Path - Bottom Right */}
      {musicPath && (
        <div 
          onClick={loadNextMusic}
          className="absolute bottom-4 right-4 text-white/70 text-xs bg-black/50 px-3 py-2 rounded backdrop-blur-sm max-w-xs overflow-hidden text-ellipsis cursor-pointer hover:bg-black/70 hover:text-white/90 transition"
        >
          <div className="font-semibold text-white/80">🎵 Music:</div>
          <div className="break-all">{musicPath}</div>
        </div>
      )}

      {/* Audio Player */}
      {musicUrl && (
        <audio
          ref={audioRef}
          src={musicUrl}
          autoPlay
          crossOrigin="anonymous"
          onEnded={handleMusicEnded}
          onError={(e) => console.error("Audio error:", e)}
        />
      )}
    </div>
  );
};