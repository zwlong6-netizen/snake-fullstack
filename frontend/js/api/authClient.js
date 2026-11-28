/**
 * @file: /Users/zwl/Desktop/test2/js/api/authClient.js
 * @description: 前端后端通信鉴权客户端 (Auth API Client)
 */

export class AuthClient {
  constructor(baseUrl = 'http://localhost:8080/api') {
    this.baseUrl = baseUrl;
    this.tokenKey = 'snake_auth_token';
    this.userKey = 'snake_auth_user';
  }

  getToken() {
    try {
      return localStorage.getItem(this.tokenKey);
    } catch (e) {
      return null;
    }
  }

  setToken(token) {
    try {
      if (token) {
        localStorage.setItem(this.tokenKey, token);
      } else {
        localStorage.removeItem(this.tokenKey);
      }
    } catch (e) {
      console.warn('[AuthClient] 无法访问 localStorage', e);
    }
  }

  getUser() {
    try {
      const data = localStorage.getItem(this.userKey);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  }

  setUser(user) {
    try {
      if (user) {
        localStorage.setItem(this.userKey, JSON.stringify(user));
      } else {
        localStorage.removeItem(this.userKey);
      }
    } catch (e) {
      console.warn('[AuthClient] 无法保存用户信息', e);
    }
  }

  async request(path, options = {}) {
    const url = `${this.baseUrl}${path}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const resp = await fetch(url, {
        ...options,
        headers
      });

      const json = await resp.json();
      if (!resp.ok || json.code !== 200) {
        throw new Error(json.message || `请求失败 (${resp.status})`);
      }
      return json.data;
    } catch (err) {
      console.warn(`[AuthClient] 请求 ${path} 异常:`, err.message);
      throw err;
    }
  }

  async register(username, password, nickname = '') {
    const data = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password, nickname })
    });
    if (data && data.token) {
      this.setToken(data.token);
      this.setUser(data.user);
    }
    return data;
  }

  async login(username, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    if (data && data.token) {
      this.setToken(data.token);
      this.setUser(data.user);
    }
    return data;
  }

  async getCurrentUser() {
    try {
      const user = await this.request('/auth/me', { method: 'GET' });
      this.setUser(user);
      return user;
    } catch (err) {
      // Token 失效清理
      this.logout();
      return null;
    }
  }

  logout() {
    this.setToken(null);
    this.setUser(null);
  }

  isLoggedIn() {
    return !!this.getToken();
  }
}

export const authClient = new AuthClient();
