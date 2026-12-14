import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Business } from '../api/types';
import { apiRequest } from '../api/client';

interface AuthContextType {
  user: User | null;
  business: Business | null;
  workspaces: Array<{ membershipId: string; role: string; business: Business }>;
  token: string | null;
  isLoading: boolean;
  login: (token: string, user: User, business: Business | null) => void;
  logout: () => void;
  switchWorkspace: (businessId: string) => Promise<void>;
  reloadProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [token, setToken] = useState<string | null>(localStorage.getItem('shopops_token'));
  const [isLoading, setIsLoading] = useState(true);

  const reloadProfile = async () => {
    try {
      if (!localStorage.getItem('shopops_token')) {
        setIsLoading(false);
        return;
      }
      const data = await apiRequest('/auth/profile');
      setUser(data.user);
      setWorkspaces(data.workspaces);

      const savedBusinessId = localStorage.getItem('shopops_business_id');
      const activeWs = data.workspaces.find((w: any) => w.business._id === savedBusinessId) || data.workspaces[0];
      if (activeWs) {
        setBusiness({
          id: activeWs.business._id,
          name: activeWs.business.name,
          slug: activeWs.business.slug,
          currency: activeWs.business.currency,
          role: activeWs.role,
          settings: activeWs.business.settings,
        });
        localStorage.setItem('shopops_business_id', activeWs.business._id);
      }
    } catch (err) {
      console.error('Failed to load profile', err);
      logout();
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    reloadProfile();
  }, [token]);

  const login = (newToken: string, newUser: User, newBusiness: Business | null) => {
    localStorage.setItem('shopops_token', newToken);
    if (newBusiness) {
      localStorage.setItem('shopops_business_id', newBusiness.id);
    }
    setToken(newToken);
    setUser(newUser);
    setBusiness(newBusiness);
    reloadProfile();
  };

  const logout = () => {
    localStorage.removeItem('shopops_token');
    localStorage.removeItem('shopops_business_id');
    setToken(null);
    setUser(null);
    setBusiness(null);
    setWorkspaces([]);
  };

  const switchWorkspace = async (businessId: string) => {
    localStorage.setItem('shopops_business_id', businessId);
    await reloadProfile();
    window.location.reload();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        workspaces,
        token,
        isLoading,
        login,
        logout,
        switchWorkspace,
        reloadProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
