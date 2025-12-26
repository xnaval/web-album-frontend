/**
 * Component Login
 * 
 * Component que mostra la pantalla d'identificacio per a l'aplicacio.
 * Permet als usuaris introduir nom d'usuari i contrasenya per accedir al sistema.
 * 
 * Caracteristiques:
 * - Formulari amb validacio basica
 * - Loading state durant l'autenticacio
 * - Mostres de missatges d'error
 * - Diseny responsive amb Tailwind CSS
 * - Icones de lucide-react
 * 
 * @component
 * @example
 * <Login onLoginSuccess={(username) => handleSuccess(username)} />
 */
import React, { useState } from 'react';
import { api } from '../services/api';
import { Lock, User } from 'lucide-react';

/**
 * Props del component Login
 * @interface LoginProps
 */
interface LoginProps {
  /** Callback executat quan l'autenticacio es realitza correctament */
  onLoginSuccess: (username: string) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  /** Nom d'usuari introduit al formulari */
  const [username, setUsername] = useState('');
  /** Contrasenya introduida al formulari */
  const [password, setPassword] = useState('');
  /** Missatge d'error si l'autenticacio falla */
  const [error, setError] = useState('');
  /** Flag per indicar si la sol.licitud d'autenticacio es en progres */
  const [loading, setLoading] = useState(false);

  /**
   * Manejador del formulari d'identificacio
   * Realitza la crida a l'API per autenticar l'usuari
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const sessionId = await api.login(username, password);
      if (sessionId) {
        api.setSessionId(sessionId);
        onLoginSuccess(username);
      } else {
        setError('Invalid response from server');
      }
    } catch (err) {
      setError('Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-xl overflow-hidden">
        <div className="bg-indigo-600 p-6 text-center">
          <h1 className="text-2xl font-bold text-white">WebAlbum</h1>
          <p className="text-indigo-200 mt-2">Identifica't per continuar</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm text-center">
              {error}
            </div>
          )}
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 block">Nom d'usuari</label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                placeholder="Enter username"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 block">Contrasenya</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                placeholder="Enter password"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg transition duration-200 flex justify-center items-center disabled:opacity-50"
          >
            {loading ? (
              <svg className="animate-spin h-5 w-5 mr-3 border-2 border-white border-t-transparent rounded-full" viewBox="0 0 24 24"></svg>
            ) : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};