/**
 * Component UserManagement - Gestio d'usuaris del sistema
 * 
 * Component que permet crear i eliminar usuaris del sistema.
 * Unicamente accessible per als administradors.
 * 
 * Caracteristiques:
 * - Formulari per afegir nous usuaris
 * - Formulari per eliminar usuaris amb confirmacio
 * - Mostres de missatges d'exit o error
 * - Validacio de camps del formulari
 * - Icones de lucide-react per a millor UX
 * 
 * @component
 * @example
 * <UserManagement onBack={() => handleBack()} />
 */
import React, { useState } from 'react';
import { api } from '../services/api';
import { Trash2, UserPlus, ArrowLeft } from 'lucide-react';

/**
 * Props del component UserManagement
 * @interface UserManagementProps
 */
interface UserManagementProps {
  /** Callback executat quan l'usuari vol tornar al dashboard */
  onBack: () => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({ onBack }) => {
  const [addUsername, setAddUsername] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [delUsername, setDelUsername] = useState('');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.addUser(addUsername, addPassword);
      setMessage({ text: `User ${addUsername} added successfully`, type: 'success' });
      setAddUsername('');
      setAddPassword('');
    } catch (err) {
      setMessage({ text: 'Failed to add user', type: 'error' });
    }
  };

  const handleDeleteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm(`Are you sure you want to delete ${delUsername}?`)) return;
    
    try {
      await api.deleteUser(delUsername);
      setMessage({ text: `User ${delUsername} deleted successfully`, type: 'success' });
      setDelUsername('');
    } catch (err) {
      setMessage({ text: 'Failed to delete user (User may not exist)', type: 'error' });
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto w-full">
        <button 
          onClick={onBack}
          className="flex items-center text-gray-600 hover:text-indigo-600 mb-6 transition"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Dashboard
        </button>

        <h2 className="text-3xl font-bold text-gray-800 mb-8">User Management</h2>

        {message && (
          <div className={`p-4 rounded-lg mb-6 ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {message.text}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-8">
          {/* Add User */}
          <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
            <div className="flex items-center mb-6 text-indigo-600">
              <UserPlus className="w-6 h-6 mr-3" />
              <h3 className="text-xl font-semibold">Register New User</h3>
            </div>
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                <input
                  type="text"
                  value={addUsername}
                  onChange={(e) => setAddUsername(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  value={addPassword}
                  onChange={(e) => setAddPassword(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition mt-4"
              >
                Add User
              </button>
            </form>
          </div>

          {/* Delete User */}
          <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
            <div className="flex items-center mb-6 text-red-600">
              <Trash2 className="w-6 h-6 mr-3" />
              <h3 className="text-xl font-semibold">Delete User</h3>
            </div>
            <form onSubmit={handleDeleteUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Username to delete</label>
                <input
                  type="text"
                  value={delUsername}
                  onChange={(e) => setDelUsername(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-red-500 outline-none"
                  required
                />
              </div>
              <div className="h-16 hidden md:block"></div> {/* Spacer to align buttons visually */}
              <button
                type="submit"
                className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition mt-4"
              >
                Delete User
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};