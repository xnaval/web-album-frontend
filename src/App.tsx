/**
 * Component App - Component principal de l'aplicacio
 * 
 * Gestiona l'enrutament principal entre les diferentes vistes:
 * - Login: Autenticacio inicial
 * - Dashboard: Menu principal amb opcions
 * - Gallery: Visualitzador de galeria d'imatges
 * - Carousel: Slideshow d'imatges aleatoris
 * - UserManagement: Gestio d'usuaris (admin only)
 * 
 * Caracteristiques:
 * - Control central de vistes (state-based routing)
 * - Gestio de sessio d'usuari
 * - Verificacio de permisos (admin)
 * 
 * @component
 */
import React, { useState } from 'react';
import { Login } from './components/Login';
import { UserManagement } from './components/UserManagement';
import { Gallery } from './components/Gallery';
import { Carousel } from './components/Carousel';
import { AppView } from './types';
import { Users, Image, PlaySquare, LogOut } from 'lucide-react';
import { api } from './services/api';

/**
 * Component App - Contenidor principal
 */
const App: React.FC = () => {
  /** Vista actual que es mostrant */
  const [view, setView] = useState<AppView>(AppView.LOGIN);
  /** Nom d'usuari autenticat */
  const [username, setUsername] = useState<string>('');
  /** Flag indicant si l'usuari és administrador */
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  /**
   * Manejador de login exitoso
   * Actualitza el username i canvia a la vista dashboard
   * Verifica si l'usuari és administrador
   */
  const handleLoginSuccess = async (user: string) => {
    setUsername(user);
    
    // Verificar si l'usuari és administrador
    try {
      const adminStatus = await api.isAdmin();
      setIsAdmin(adminStatus);
      console.log(`[App] Usuari ${user} és admin: ${adminStatus}`);
    } catch (error) {
      console.error('Failed to check admin status:', error);
      setIsAdmin(false);
    }
    
    setView(AppView.DASHBOARD);
  };

  /**
   * Manejador de logout
   * Neteja la sessio i torna a la vista de login
   */
  const handleLogout = () => {
    setUsername('');
    setIsAdmin(false);
    setView(AppView.LOGIN);
    // In a real app, clear session from API service or local storage
  };

  const renderDashboard = () => (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-4xl w-full">
        <div className="flex justify-between items-center mb-12">
            <div>
                <h1 className="text-3xl font-extrabold text-gray-900">Hola, {username}</h1>
                <p className="text-gray-500 mt-1">Selecciona una opció per continuar</p>
            </div>
            <button 
                onClick={handleLogout}
                className="flex items-center text-gray-600 hover:text-red-600 transition"
            >
                <LogOut className="w-5 h-5 mr-2" />
                Sign Out
            </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Option 1: User Management (Conditional) */}
          {isAdmin && (
            <button
              onClick={() => setView(AppView.USER_MANAGEMENT)}
              className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col items-center text-center group"
            >
              <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Users size={32} />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Gestió d'usuaris</h3>
              <p className="text-gray-500 text-sm">Afegeix o elimina usuaris del sistema.</p>
            </button>
          )}

          {/* Option 2: Photo Gallery */}
          <button
            onClick={() => setView(AppView.GALLERY)}
            className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col items-center text-center group"
          >
            <div className="w-16 h-16 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Image size={32} />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Galeria de fotos</h3>
            <p className="text-gray-500 text-sm">Navega per carpetes i visualitza fotos.</p>
          </button>

          {/* Option 3: Carousel */}
          <button
            onClick={() => setView(AppView.CAROUSEL)}
            className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col items-center text-center group"
          >
            <div className="w-16 h-16 bg-pink-50 text-pink-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <PlaySquare size={32} />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Presentació</h3>
            <p className="text-gray-500 text-sm">Inicia una presentació aleatòria de fotos.</p>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="font-sans antialiased text-gray-900 h-full">
      {view === AppView.LOGIN && <Login onLoginSuccess={handleLoginSuccess} /> }
      {view === AppView.DASHBOARD && renderDashboard()}
      {view === AppView.USER_MANAGEMENT && (
        <UserManagement onBack={() => setView(AppView.DASHBOARD)} />
      )}
      {view === AppView.GALLERY && (
        <Gallery onBackToMenu={() => setView(AppView.DASHBOARD)} />
      )}
      {view === AppView.CAROUSEL && (
        <Carousel onClose={() => setView(AppView.DASHBOARD)} />
      )}
    </div>
  );
};

export default App;