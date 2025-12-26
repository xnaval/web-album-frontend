/**
 * Fitxer de definicio de tipus i enumeracions per a l'aplicacio
 */

/**
 * Interface per a la resposta del login
 * @interface LoginResponse
 */
export interface LoginResponse {
  /** Token de sessio retornat pel servidor */
  sessionId?: string;
  // Handle case where it might be returned differently, but assuming standard JSON
  [key: string]: any;
}

/**
 * Interface per a errors de l'API
 * @interface ApiError
 */
export interface ApiError {
  /** Missatge d'error retornat pel servidor */
  error: string;
}

/**
 * Enumeracio de les vistes principals de l'aplicacio
 * @enum AppView
 */
export enum AppView {
  /** Vista de login/autenticacio */
  LOGIN = 'LOGIN',
  /** Vista del dashboard principal */
  DASHBOARD = 'DASHBOARD',
  /** Vista de gestio d'usuaris (solo admin) */
  USER_MANAGEMENT = 'USER_MANAGEMENT',
  /** Vista de galeria d'imatges */
  GALLERY = 'GALLERY',
  /** Vista de carousel/presentacio de diapositives */
  CAROUSEL = 'CAROUSEL'
}

/**
 * Tipus per a les transicions de visualitzacio
 * @typedef TransitionType
 */
export type TransitionType = 'fade' | 'slide' | 'zoom';