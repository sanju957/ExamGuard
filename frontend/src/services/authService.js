import api from './api';

export const authService = {
  async login(credentials, options = {}) {
    const data = await api.post('/auth/login', credentials, options);
    if (data?.access_token) {
      api.setToken(data.access_token);
    }
    return data;
  },

  async register(teacherData, options = {}) {
    return api.post('/auth/register', teacherData, options);
  },

  async getProfile(options = {}) {
    return api.get('/auth/me', options);
  },

  logout() {
    api.clearAuth();
    window.location.href = '/teacher/login';
  },

  isAuthenticated() {
    return !!api.getToken();
  },
};

export default authService;

