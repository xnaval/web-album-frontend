import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { api } from '../services/api';
import { SecureImage } from './SecureImage';
import { ArrowLeft, Image as ImageIcon, ChevronLeft, ChevronRight, X, Home, Grid3X3, Sparkles } from 'lucide-react';

interface GalleryProps {
  onBackToMenu: () => void;
}

export const Gallery: React.FC<GalleryProps> = ({ onBackToMenu }) => {
  const [currentPath, setCurrentPath] = useState('');
  const [folders, setFolders] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [folderIconAbortSignal, setFolderIconAbortSignal] = useState<AbortSignal | undefined>();
  const [collageMode, setCollageModeState] = useState<'grid' | 'dynamic'>(() => {
    const stored = localStorage.getItem('galleryViewMode');
    return (stored as 'grid' | 'dynamic') || 'dynamic';
  });

  const setCollageMode = (mode: 'grid' | 'dynamic') => {
    setCollageModeState(mode);
    localStorage.setItem('galleryViewMode', mode);
    setHoveredIndex(null);
  };

  const fetchData = useCallback(async (path: string) => {
    setLoading(true);
    // Actualitza el signal per a les noves imatges de carpetes
    setFolderIconAbortSignal(api.getFolderIconAbortSignal());
    try {
      const [fetchedFolders, fetchedImages] = await Promise.all([
        api.getFolders(path),
        api.getImagePaths(path)
      ]);
      setFolders(fetchedFolders);
      setImages(fetchedImages);
    } catch (error) {
      console.error("Error fetching gallery data", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(currentPath);
  }, [currentPath, fetchData]);

  const handleFolderClick = (folderPath: string) => {
    // Cancel pending folder icon loads before navigating
    api.cancelPendingFolderIcons();
    // Backend returns full paths, use them directly
    setCurrentPath(folderPath);
  };

  const handleUpLevel = () => {
    if (!currentPath) {
        onBackToMenu();
        return;
    }
    
    // Web paths might use / or \ depending on backend, prompt implies generic structure.
    // Assuming backend handles standard / separators.
    if (!currentPath.includes('/')) {
        setCurrentPath('');
    } else {
        const parts = currentPath.split('/');
        parts.pop();
        setCurrentPath(parts.join('/'));
    }
  };

  const handleToMenu = () => {
    setCurrentPath('');
    onBackToMenu();
  };

  const handleImageClick = (index: number) => {
    setSelectedImageIndex(index);
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedImageIndex !== null && selectedImageIndex < images.length - 1) {
      setSelectedImageIndex(selectedImageIndex + 1);
    }
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedImageIndex !== null && selectedImageIndex > 0) {
      setSelectedImageIndex(selectedImageIndex - 1);
    }
  };

  // Generate random size for collage effect
  const getImageSize = (index: number) => {
    // Use index as seed for consistent sizing
    const sizes = [
      { width: 200, height: 200, span: 'col-span-1 row-span-1' },
      { width: 300, height: 200, span: 'col-span-2 row-span-1' },
      { width: 200, height: 300, span: 'col-span-1 row-span-2' },
      { width: 300, height: 300, span: 'col-span-2 row-span-2' },
      { width: 250, height: 200, span: 'col-span-1 row-span-1' },
    ];
    return sizes[index % sizes.length];
  };

  const collagePalette = [
    // Add your custom colors here
    '#FF5733', '#33FF57', '#3357FF', '#F1C40F', '#9B59B6', '#2ECC71', '#E74C3C', '#3498DB'
  ];

  const hashToNumber = (hash: string) => {
    let h = 0;
    for (let i = 0; i < hash.length; i++) {
      h = Math.imul(h ^ hash.charCodeAt(i), 2654435761) | 0;
    }
    return Math.abs(h);
  };

  const collageItems = useMemo(() => images.map((imagePath, index) => {
    const seed = hashToNumber(`${imagePath}-${index}`);
    const widths = [260, 320, 380];
    const ratios = [0.65, 0.8, 1, 1.2];
    const width = widths[Math.abs(seed) % widths.length];
    const aspect = ratios[Math.abs(seed) % ratios.length];
    
    return {
      imagePath,
      index,
      width,
      height: Math.round(width * aspect),
      rotate: ((seed % 9) - 4) * 0.8,
      translateY: ((seed >> 3) % 11 - 5) * 4,
      accent: collagePalette[seed % collagePalette.length],
      shadowClass: ['shadow-md', 'shadow-lg', 'shadow-xl'][Math.abs(seed) % 3],
      saturation: 95 + (Math.abs(seed) % 4) * 5,
    };
  }), [images]);

  // Full Screen Image Viewer Modal
  const renderModal = () => {
    if (selectedImageIndex === null) return null;
    const imagePath = images[selectedImageIndex];

    return (
      <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center backdrop-blur-sm">
        <button 
          onClick={() => setSelectedImageIndex(null)}
          className="absolute top-4 right-4 text-white hover:text-gray-300 p-2 z-50 bg-black/50 rounded-full"
        >
          <X size={32} />
        </button>

        <div className="w-full h-full flex items-center justify-center relative p-4">
           {selectedImageIndex > 0 && (
            <button 
                onClick={handlePrevImage}
                className="absolute left-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition z-50"
            >
                <ChevronLeft size={32} />
            </button>
           )}

            <div className="relative w-full h-full flex items-center justify-center">
                <SecureImage 
                    key={imagePath} // Key change forces remount for new image
                    srcUrl={api.getFullImageUrl(imagePath)}
                    className="max-w-full max-h-full object-contain shadow-2xl"
                    alt={imagePath}
                />
                <div className="absolute bottom-4 text-white/70 text-sm bg-black/50 px-3 py-1 rounded">
                    {selectedImageIndex + 1} / {images.length}
                </div>
            </div>

           {selectedImageIndex < images.length - 1 && (
            <button 
                onClick={handleNextImage}
                className="absolute right-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition z-50"
            >
                <ChevronRight size={32} />
            </button>
           )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-gray-100">

      {/* Header */}
      <div className="bg-white shadow-sm p-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center space-x-3 overflow-hidden">
             <button onClick={handleToMenu} className="p-2 hover:bg-gray-100 rounded-full transition text-gray-600" title="Menú principal">
                <Home size={20} />
            </button>
            {currentPath && <button onClick={handleUpLevel} className="p-2 hover:bg-gray-100 rounded-full transition text-gray-600" title="Carpeta superior">
                <ArrowLeft size={20} />
            </button>}
            <h2 className="text-lg font-semibold text-gray-800 truncate">
                {currentPath || 'Àlbum'}
            </h2>
        </div>
        <div className="flex items-center space-x-3">
          {images.length > 0 && (
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setCollageMode('grid')}
                className={`p-2 rounded transition ${
                  collageMode === 'grid'
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
                title="Mode Graella"
              >
                <Grid3X3 size={18} />
              </button>
              <button
                onClick={() => setCollageMode('dynamic')}
                className={`p-2 rounded transition ${
                  collageMode === 'dynamic'
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
                title="Mode Dinàmic"
              >
                <Sparkles size={18} />
              </button>
            </div>
          )}
          <div className="text-xs text-gray-500 hidden sm:block">
              {folders.length} Carpetes, {images.length} Imatges
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {loading && images.length === 0 && folders.length === 0 ? (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        ) : (
            <>
                {/* Horizontal Folders List */}
                {folders.length > 0 && (
                    <div className="mb-8">
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3 ml-1">Carpetes</h3>
                        <div className="flex overflow-x-auto pb-4 space-x-4 custom-scrollbar">
                            {folders.map((folderPath) => {
                                // Extract just the folder name from the full path
                                const folderName = folderPath.split('/').pop() || folderPath;
                                return (
                                    <button
                                        key={folderPath}
                                        onClick={() => handleFolderClick(folderPath)}
                                        className="flex-shrink-0 w-32 group flex flex-col items-center space-y-2 focus:outline-none"
                                    >
                                        <div className="w-32 h-24 rounded-lg bg-indigo-50 border-2 border-indigo-100 group-hover:border-indigo-400 group-hover:shadow-md transition overflow-hidden relative flex items-center justify-center">
                                            <SecureImage 
                                                srcUrl={api.getFolderIconUrl(folderPath, 150, 150)}
                                                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition duration-300"
                                                placeholder=""
                                                abortSignal={folderIconAbortSignal}
                                            />
                                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                                {/* Overlay icon if image fails or just for style */}
                                            </div>
                                        </div>
                                        <span className="text-xs font-medium text-gray-700 truncate w-full text-center group-hover:text-indigo-700">
                                            {folderName}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Images Collage */}
                {images.length > 0 ? (
                    <div>
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3 ml-1">Imatges</h3>
                        { collageMode === 'dynamic' && (
                        <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 [column-fill:balance]">
                          {collageItems.map(item => {
                            const transform = hoveredIndex === item.index
                              ? 'translateY(0) rotate(0deg)'
                              : `translateY(${item.translateY}px) rotate(${item.rotate}deg)`;
                            return (
                              <div key={item.imagePath} className="mb-4 break-inside-avoid">
                                <div
                                  role="button"
                                  tabIndex={0}
                                  onMouseEnter={() => setHoveredIndex(item.index)}
                                  onMouseLeave={() => setHoveredIndex(null)}
                                  onClick={() => handleImageClick(item.index)}
                                  onKeyDown={evt => (evt.key === 'Enter' || evt.key === ' ') && handleImageClick(item.index)}
                                  className={`relative group rounded-3xl overflow-hidden cursor-zoom-in transition-transform duration-500 ${item.shadowClass}`}
                                  style={{ transform, background: `linear-gradient(135deg, ${item.accent}12, transparent 60%)` }}
                                >
                                  <SecureImage
                                    srcUrl={api.getCroppedImageUrl(item.imagePath, item.width, item.height)}
                                    className="w-full h-auto object-cover transition duration-500 group-hover:scale-[1.05]"
                                    alt="Gallery item"
                                    style={{ filter: `saturate(${item.saturation}%)` }}
                                  />
                                  <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-500" style={{ background: `linear-gradient(135deg, ${item.accent}33, transparent)` }} />
                                  <div className="pointer-events-none absolute bottom-3 left-3 text-white text-xs font-semibold drop-shadow-lg opacity-0 group-hover:opacity-100">
                                    {item.imagePath.split('/').pop()}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>)}
                        { collageMode === 'grid' && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 auto-rows-[150px] gap-3">
                            {images.map((imagePath, index) => {
                                const size = getImageSize(index);
                                return (
                                    <div 
                                        key={imagePath} 
                                        className={`${size.span} rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group bg-gray-200`}
                                        onClick={() => handleImageClick(index)}
                                    >
                                        <SecureImage 
                                            srcUrl={api.getCroppedImageUrl(imagePath, size.width, size.height)}
                                            className="w-full h-full object-cover transform group-hover:scale-105 transition duration-500"
                                            alt="Gallery item"
                                        />
                                    </div>
                                );
                            })}
                        </div>)}

                    </div>
                ) : (
                   !loading && folders.length === 0 && (
                       <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                           <ImageIcon size={48} className="mb-2 opacity-50" />
                           <p>No hi ha imatges en aquesta carpeta</p>
                       </div>
                   )
                )}
            </>
        )}
      </div>

      {renderModal()}
    </div>
  );
};