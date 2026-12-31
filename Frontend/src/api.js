import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Get authentication token
export const getToken = () => {
  return (
    localStorage.getItem('token') ||
    sessionStorage.getItem('token')
  );
};

// Automatically attach JWT to protected requests
api.interceptors.request.use(
  (config) => {
    const token = getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Clear authentication token
export const clearToken = () => {
  localStorage.removeItem('token');
  sessionStorage.removeItem('token');
};

export default api;