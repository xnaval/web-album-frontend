/**
 * Component SecureImage
 * 
 * Component React que carrega imatges de forma segura des d'una URL d'API,
 * convertint el blob de la resposta a una URL d'objecte local per a una
 * visualització segura dins del navegador.
 * 
 * Característiques principals:
 * - Suporta tokens de sessió a través del servei API
 * - Gestiona loading states amb animació de pulsació
 * - Mostra error state si la càrrega falla
 * - Neteja automàtica de recursos (URL d'objecte) quan es desmunta
 * - Accepta totes les props estàndard d'HTMLImageElement
 * 
 * @component
 * @example
 * <SecureImage 
 *   srcUrl={api.getFullImageUrl('/path/to/image.jpg')}
 *   alt="Imatge de galeria"
 *   className="w-full h-auto object-cover"
 * />
 */
import React, { useEffect, useState } from 'react';
import { api } from '../services/api';

/**
 * Props per al component SecureImage
 * 
 * @interface SecureImageProps
 * @extends React.ImgHTMLAttributes<HTMLImageElement>
 */
interface SecureImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  /** URL de l'API per descarregar la imatge (ex: /Album/image/path) */
  srcUrl: string;
  /** URL de la imatge placeholder mentre es carrega (per defecte: imatge borrosa de Picsum) */
  placeholder?: string;
  /** AbortSignal opcional per cancel·lar la càrrega en curs */
  abortSignal?: AbortSignal;
}

/**
 * Component SecureImage - Renderització
 * 
 * Gestiona la càrrega segura d'imatges amb tres estats:
 * 1. Loading: Mostra una animació de pulsació gris mentre es descarrega
 * 2. Error: Mostra un missatge d'error si la descarrega falla
 * 3. Success: Mostra la imatge descàrregada correctament
 * 
 * La imatge es descarrega com a blob a través de l'API (que inclou tokens de sessió)
 * i es converteix a una URL d'objecte local per a seguretat.
 */
export const SecureImage: React.FC<SecureImageProps> = ({ srcUrl, placeholder = "https://picsum.photos/200/200?blur", className, alt, abortSignal, ...props }) => {
  /** URL d'objecte de la imatge descàrregada (null mentre es carrega) */
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  /** Flag indicant si la imatge està en procés de càrrega */
  const [loading, setLoading] = useState(true);
  /** Flag indicant si ha ocorregut un error durant la càrrega */
  const [error, setError] = useState(false);

  /**
   * Efecte de cicle de vida per descarregar la imatge
   * 
   * Quan srcUrl canvia:
   * 1. Marca la variable `active` per rastrejar si el component és actiu
   * 2. Reinicia els states de loading i error
   * 3. Crida a api.fetchImageBlob() per descarregar la imatge com a blob
   * 4. Converteix el blob a una URL d'objecte local i l'emmagatzema
   * 5. En el cleanup: marca `active` com a fals i revoca la URL d'objecte
   *
   * La variable `active` evita actualitzacions d'state si el component es desmunta
   * (race condition prevencio quan les descàrregues són més lentes que el desmuntatge)
   */
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);

    const fetchImage = async () => {
      try {
        // Descarrega la imatge com a blob a través de l'API segura
        const url = await api.fetchImageBlob(srcUrl, abortSignal);
        if (active) {
          // Només actualitza l'state si el component segueix actiu
          setObjectUrl(url);
          setLoading(false);
        }
      } catch (err) {
        // Ignora els errors per AbortError (cancel·lació intencional)
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        if (active) {
          console.error("No ha estat possible carregar la imatge:", srcUrl, err);
          setError(true);
          setLoading(false);
        }
      }
    };

    fetchImage();

    // Cleanup: marca com inactiu i neteja les URLs d'objecte
    return () => {
      active = false;
      if (objectUrl) {
        // Libera la memòria revocar la URL d'objecte
        URL.revokeObjectURL(objectUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [srcUrl, abortSignal]);

  // State d'error: mostra un placeholder gris amb text d'error
  if (error) {
    return (
      <div className={`bg-gray-200 flex items-center justify-center text-gray-400 text-xs p-2 ${className}`} style={{ minHeight: '100px' }}>
        Error en carregar
      </div>
    );
  }

  // State de loading: mostra una animació de pulsació
  if (loading) {
     return (
        <div className={`animate-pulse bg-gray-300 ${className}`} style={{ minHeight: '100px' }} />
     );
  }

  // State d'èxit: mostra la imatge descàrregada amb les props proporcionades
  return (
    <img 
      src={objectUrl || placeholder} 
      alt={alt} 
      className={className} 
      {...props} 
    />
  );
};