import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCurrentUser, loginUser, registerUser } from '../services/backendConnection';

const AuthContext = createContext(null);

const TOKEN_KEY = 'auction_auth_token';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [loading, setLoading] = useState(true);

  // Restore user session on startup
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (storedToken) {
        try {
          const res = await getCurrentUser(storedToken);
          if (res.success && res.user) {
            setUser(res.user);
            setToken(storedToken);
          } else {
            // Token is invalid, expired, or user is blocked
            console.warn('Session expired or invalid:', res.message);
            localStorage.removeItem(TOKEN_KEY);
            setUser(null);
            setToken(null);
          }
        } catch (error) {
          console.error('Session initialization error:', error);
          localStorage.removeItem(TOKEN_KEY);
          setUser(null);
          setToken(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  /**
   * Login handler — supports both:
   * 1. (userObject, tokenString) session hydration
   * 2. (emailString, passwordString) authentication
   */
  const login = async (emailOrUser, passwordOrToken) => {
    // If called with (user, token) session data
    if (emailOrUser && typeof emailOrUser === 'object' && passwordOrToken && typeof passwordOrToken === 'string') {
      const userObj = emailOrUser;
      const tokenStr = passwordOrToken;
      localStorage.setItem(TOKEN_KEY, tokenStr);
      setToken(tokenStr);
      setUser(userObj);
      return { success: true, user: userObj, token: tokenStr };
    }

    // If called with (email, password) credentials
    try {
      const res = await loginUser({ email: emailOrUser, password: passwordOrToken });
      if (res.success && res.token && res.user) {
        localStorage.setItem(TOKEN_KEY, res.token);
        setToken(res.token);
        setUser(res.user);
        return { success: true, user: res.user, token: res.token };
      }
      return { success: false, message: res.message || 'Login failed' };
    } catch (error) {
      console.error('Login action error:', error);
      return { success: false, message: error.message || 'Login failed' };
    }
  };

  /**
   * Register handler — supports both:
   * 1. (userObject, tokenString) session hydration
   * 2. (registrationData) user registration API call
   */
  const register = async (userDataOrObject, optionalToken) => {
    // If called with (user, token) session data
    if (userDataOrObject && typeof userDataOrObject === 'object' && optionalToken && typeof optionalToken === 'string') {
      const userObj = userDataOrObject;
      const tokenStr = optionalToken;
      localStorage.setItem(TOKEN_KEY, tokenStr);
      setToken(tokenStr);
      setUser(userObj);
      return { success: true, user: userObj, token: tokenStr };
    }

    try {
      const res = await registerUser(userDataOrObject);
      if (res.success && res.token && res.user) {
        localStorage.setItem(TOKEN_KEY, res.token);
        setToken(res.token);
        setUser(res.user);
        return { success: true, user: res.user, token: res.token };
      }
      return { success: false, message: res.message || 'Registration failed' };
    } catch (error) {
      console.error('Register action error:', error);
      return { success: false, message: error.message || 'Registration failed' };
    }
  };

  /**
   * Logout handler
   */
  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setToken(null);
  };

  /**
   * Update user in context
   */
  const updateUser = (updatedUser) => {
    setUser((prev) => ({ ...prev, ...updatedUser }));
  };

  const value = {
    user,
    token,
    isAuthenticated: !!user && !!token,
    loading,
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
