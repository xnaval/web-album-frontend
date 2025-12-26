/**
 * Servei d'API - ApiService
 * 
 * Classe responsable de totes les comunicacions amb el backend.
 * 
 * Característiques principals:
 * - Gestiona l'autenticació d'usuaris i els tokens de sessió
 * - Maneja les crides a endpoints d'album (carpetes i imatges)
 * - Suporta gestió d'usuaris (crear i eliminar)
 * - Aplica automàticament el token de sessió a totes les sol·licituds
 * - Descarrega imatges com a blobs per a seguretat
 * - Genera URLs per a imatges redimensionades
 * - Carrega la BASE_URL de forma dinamica desde public/config.json
 * 
 * Configuracio:
 * La URL base del backend es carrega desde public/config.json sense necessitat
 * de recompilar l'aplicacio. Per cambiar-la, simplement modifica config.json
 */

// Per resoldre issues de CORS quan es crida el backend extern desde el navegador,
// es routegen les sol·licituds a traves d'un proxy CORS.
// La BASE_URL es carrega dinamicament des de public/config.json

let BASE_URL = 'http://localhost:5052'; // Default fallback

// Configuració del carousel
export let CAROUSEL_CONFIG = {
  transitionDuration: 1000,  // ms entre transicions de foto
  imageInterval: 3000        // ms per veure cada foto
};

/**
 * Carrega la configuracio des del fitxer config.json
 */
const loadConfig = async (): Promise<void> => {
  try {
    const response = await fetch('config.json');
    if (response.ok) {
      const config = await response.json();
      if (config.apiBaseUrl) {
        BASE_URL = config.apiBaseUrl;
        console.log(`[API Config] Base URL carregada: ${BASE_URL}`);
      }
      // Carregar configuració del carousel
      if (config.carouselTransitionDuration) {
        CAROUSEL_CONFIG.transitionDuration = config.carouselTransitionDuration;
        console.log(`[API Config] Transition duration: ${CAROUSEL_CONFIG.transitionDuration}ms`);
      }
      if (config.carouselImageInterval) {
        CAROUSEL_CONFIG.imageInterval = config.carouselImageInterval;
        console.log(`[API Config] Image interval: ${CAROUSEL_CONFIG.imageInterval}ms`);
      }
    }
  } catch (error) {
    console.warn('[API Config] Error carregant config.json:', error);
  }
};

loadConfig();

/**
 * Classe ApiService
 * Gestiona totes les comunicacions amb l'API del backend
 */
class ApiService {
  /** Token de sessió de l'usuari actual */
  private sessionId: string | null = null;
  
  /** Controller per cancel·lar crides de carregament d'imatges de carpetes */
  private folderIconAbortController: AbortController | null = null;

  /**
   * Estableix el token de sessió per a l'usuari actual
   * @param id - El token de sessió retornat pel backend
   */
  setSessionId(id: string) {
    this.sessionId = id;
  }

  /**
   * Obté el token de sessió actual
   * @returns El token de sessió o null si no n'hi ha cap
   */
  getSessionId() {
    return this.sessionId;
  }

  /**
   * Genera les capçaleres HTTP estàndard per a les sol·licituds
   * Inclou automàticament el token de sessió si existeix
   * 
   * @param contentType - Tipus de contingut (per defecte: application/json)
   * @returns Objecte de capçaleres HTTP
   */
  private getHeaders(contentType: string | null = 'application/json') {
    const headers: HeadersInit = {};
    if (this.sessionId) {
      headers['X-Session-Id'] = this.sessionId;
    }
    if (contentType) {
      headers['Content-Type'] = contentType;
    }
    return headers;
  }

  /**
   * Autentica un usuari amb nom d'usuari i contrasenya
   * 
   * @param username - Nom d'usuari
   * @param password - Contrasenya
   * @returns Token de sessió de l'usuari
   * @throws Error si l'autenticació falla
   */
  async login(username: string, password: string): Promise<string> {
    const response = await fetch(`${BASE_URL}/User/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) throw new Error('Login failed');
    
    // The prompt implies it returns an ID. It might be a raw string or JSON.
    // Trying to parse JSON first.
    const text = await response.text();
    try {
      const json = JSON.parse(text);
      if (typeof json === 'string') return json;
      if (json.sessionId) return json.sessionId;
      return text; // Fallback if it's just a raw string in body
    } catch {
      return text.replace(/"/g, ''); // Fallback for raw string
    }
  }

  /**
   * Afegeix un nou usuari al sistema
   * Requereix autenticació (token de sessió)
   * 
   * @param username - Nom del nou usuari
   * @param password - Contrasenya del nou usuari
   * @throws Error si l'usuari ja existeix o falla la creació
   */
  async addUser(username: string, password: string): Promise<void> {
    const response = await fetch(`${BASE_URL}/User/register`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ username, password }),
    });
    if (!response.ok) throw new Error('Failed to register user');
  }

  /**
   * Elimina un usuari del sistema
   * Requereix autenticació (token de sessió)
   * 
   * @param username - Nom de l'usuari a eliminar
   * @throws Error si l'usuari no existeix o falla l'eliminació
   */
  async deleteUser(username: string): Promise<void> {
    const response = await fetch(`${BASE_URL}/User/delete`, {
      method: 'DELETE',
      headers: this.getHeaders(),
      body: JSON.stringify({ username }),
    });
    if (!response.ok) throw new Error('Failed to delete user');
  }

  /**
   * Verifica si l'usuari actual és administrador
   * Requereix autenticació (token de sessió)
   * 
   * @returns Promise que retorna true si és admin, false si no
   * @throws Error si falla la verificació
   */
  async isAdmin(): Promise<boolean> {
    const response = await fetch(`${BASE_URL}/User/is-admin`, {
      method: 'GET',
      headers: this.getHeaders(null),
    });
    if (!response.ok) return false;
    const text = await response.text();
    return text.toLowerCase() === 'true';
  }

  /**
   * Obté la llista de subcarpetes en una ruta
   * 
   * @param folder - Ruta de la carpeta (ex: 'Fotos' o 'Fotos/2024')
   * @returns Array de paths complets de subcarpetes
   */
  async getFolders(folder: string): Promise<string[]> {
    const url = `${BASE_URL}/Album/folders/${encodeURIComponent(folder)}`;
    const response = await fetch(url, {
      headers: this.getHeaders(null),
    });
    if (!response.ok) return [];
    return await response.json();
  }

  /**
   * Obté la llista d'imatges en una carpeta
   * 
   * @param folder - Ruta de la carpeta (ex: 'Fotos' o 'Fotos/2024')
   * @returns Array de paths complets dels fitxers d'imatge
   */
  async getImagePaths(folder: string): Promise<string[]> {
    const url = `${BASE_URL}/Album/image-paths/${encodeURIComponent(folder)}`;
    const response = await fetch(url, {
      headers: this.getHeaders(null),
    });
    if (!response.ok) return [];
    return await response.json();
  }

  /**
   * Genera una URL per obtenir una imatge de carpeta (thumbnail)
   * 
   * @param folder - Ruta de la carpeta
   * @param w - Amplada desitjada en píxels
   * @param h - Altura desitjada en píxels
   * @returns URL de l'endpoint d'imatge de carpeta
   */
  getFolderIconUrl(folder: string, w: number, h: number): string {
    return `${BASE_URL}/Album/folder-icon/${encodeURIComponent(folder)}?width=${w}&height=${h}`;
  }

  /**
   * Retorna la URL per obtenir una imatge redimensionada, utilitzant l'endpoint corresponent
   * @param path Path de la imatge
   * @param w Amplada desitjada en píxels
   * @param h Altura desitjada en píxels
   * @returns URL de l'endpoint d'imatge redimensionada
   */
  getResizedImageUrl(path: string, w: number, h: number): string {
    return `${BASE_URL}/Album/image-resized/${encodeURIComponent(path)}?width=${w}&height=${h}`;
  }

  /**
   * Retorna la URL per obtenir una imatge retallada, utilitzant l'endpoint corresponent
   * @param path Path de la imatge
   * @param w Amplada desitjada en píxels
   * @param h Altura desitjada en píxels
   * @returns URL de l'endpoint d'imatge retallada
   */
  getCroppedImageUrl(path: string, w: number, h: number): string {
    return `${BASE_URL}/Album/image-cropped/${encodeURIComponent(path)}?width=${w}&height=${h}`;
  }

  /**
   * Retorna la URL per obtenir una imatge completa, utilitzant l'endpoint corresponent
   * @param path Path de la imatge
   * @returns URL de l'endpoint d'imatge completa
   */
  getFullImageUrl(path: string): string {
    return `${BASE_URL}/Album/image/${encodeURIComponent(path)}`;
  }

  /**
   * Obté el path d'una imatge aleatòria
   * El backend retorna només el path (sense dimensions)
   * 
   * @returns Promise amb el path de la imatge aleatòria
   */
  async getRandomImagePath(): Promise<string> {
    const url = `${BASE_URL}/Album/random-image-path`;
    const response = await fetch(url, {
      headers: this.getHeaders(null),
    });
    if (!response.ok) throw new Error('Failed to fetch random image path');
    const text = await response.text();
    return text.replace(/"/g, '');
  }

  /**
   * Obté el path d'un fitxer de música aleatori
   * El backend retorna només el path (sense l'arxiu)
   * Validació de sessió per header (X-Session-Id)
   * 
   * @returns Promise amb el path de la música aleatòria
   */
  async getRandomMusicPath(): Promise<string> {
    const url = `${BASE_URL}/Album/random-music-path`;
    const response = await fetch(url, {
      headers: this.getHeaders(null),
    });
    if (!response.ok) throw new Error('Failed to fetch random music path');
    const text = await response.text();
    return text.replace(/"/g, '');
  }

  /**
   * Genera una URL per obtenir un fitxer de música específic
   * El backend retorna directament l'arxiu audio/mpeg
   * Validació de sessió per query parameter
   * 
   * @param path - Path del fitxer de música
   * @returns URL de l'endpoint music amb sessionId com a query parameter
   */
  getMusicFileUrl(path: string): string {
    const url = `${BASE_URL}/Album/music/${encodeURIComponent(path)}`;
    // Afegir sessionId com a query parameter si existeix
    if (this.sessionId) {
      return `${url}?sessionId=${encodeURIComponent(this.sessionId)}`;
    }
    return url;
  }

  /** 
   * Útil quan l'usuari navega a una altra carpeta per evitar carregaments innecessaris
   */
  cancelPendingFolderIcons(): void {
    if (this.folderIconAbortController) {
      this.folderIconAbortController.abort();
      this.folderIconAbortController = null;
    }
  }

  /**
   * Inicia un nou controller per a crides de carregament d'imatges de carpetes
   * Cancel·la qualsevol carda anterior en curs
   */
  private initFolderIconController(): AbortController {
    this.cancelPendingFolderIcons();
    this.folderIconAbortController = new AbortController();
    return this.folderIconAbortController;
  }

  /**
   * Obté un blob d'imatge a partir d'una URL i retorna un ObjectURL per a ús en la UI
   * @param url URL de la imatge
   * @param signal Opcional AbortSignal per cancel·lar la petició
   * @returns Promise amb l'ObjectURL de la imatge
   */
  async fetchImageBlob(url: string, signal?: AbortSignal): Promise<string> {
    const response = await fetch(url, {
      headers: this.getHeaders(null), // No content-type for GET
      signal: signal,
    });
    if (!response.ok) throw new Error('Failed to fetch image');
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }

  /**
   * Obté l'AbortSignal per a les crides de carregament d'imatges de carpetes
   * @returns AbortSignal per passar a les crides de fetch
   */
  getFolderIconAbortSignal(): AbortSignal {
    return this.initFolderIconController().signal;
  }
}

export const api = new ApiService();