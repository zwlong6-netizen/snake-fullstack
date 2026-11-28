/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/AuthUI.js
 * @description: 前端登录与认证交互弹窗控制器
 */
import { authClient } from '../api/authClient.js';

export class AuthUI {
  constructor() {
    this.modal = document.getElementById('auth-modal');
    this.openBtn = document.getElementById('btn-auth-open');
    this.closeBtn = document.getElementById('btn-close-auth');
    this.submitBtn = document.getElementById('btn-auth-submit');
    this.tabLogin = document.getElementById('tab-auth-login');
    this.tabRegister = document.getElementById('tab-auth-register');
    this.inputUsername = document.getElementById('auth-input-username');
    this.inputPassword = document.getElementById('auth-input-password');
    this.inputNickname = document.getElementById('auth-input-nickname');
    this.groupNickname = document.getElementById('auth-group-nickname');
    this.tipMsg = document.getElementById('auth-tip-msg');

    this.loggedInBox = document.getElementById('auth-logged-in-box');
    this.usernameLabel = document.getElementById('auth-username-label');
    this.logoutBtn = document.getElementById('btn-auth-logout');

    this.currentMode = 'login'; // 'login' | 'register'
  }

  init() {
    if (!this.modal) return;

    this.openBtn?.addEventListener('click', () => this.showModal());
    this.closeBtn?.addEventListener('click', () => this.hideModal());
    this.tabLogin?.addEventListener('click', () => this.switchMode('login'));
    this.tabRegister?.addEventListener('click', () => this.switchMode('register'));
    this.submitBtn?.addEventListener('click', () => this.handleSubmit());
    this.logoutBtn?.addEventListener('click', () => this.handleLogout());

    // 回车快捷提交
    const handleEnter = (e) => {
      if (e.key === 'Enter') this.handleSubmit();
    };
    this.inputUsername?.addEventListener('keydown', handleEnter);
    this.inputPassword?.addEventListener('keydown', handleEnter);
    this.inputNickname?.addEventListener('keydown', handleEnter);

    // 初始化渲染登录态
    this.renderAuthState();
    this.checkSession();
  }

  async checkSession() {
    if (authClient.isLoggedIn()) {
      try {
        await authClient.getCurrentUser();
        this.renderAuthState();
      } catch (e) {
        this.renderAuthState();
      }
    }
  }

  renderAuthState() {
    const user = authClient.getUser();
    if (user && this.loggedInBox && this.openBtn) {
      this.openBtn.classList.add('hidden');
      this.loggedInBox.classList.remove('hidden');
      if (this.usernameLabel) {
        this.usernameLabel.textContent = user.nickname || user.username;
      }
    } else {
      this.openBtn?.classList.remove('hidden');
      this.loggedInBox?.classList.add('hidden');
    }
  }

  showModal() {
    this.modal?.classList.remove('hidden');
    this.clearTips();
    this.inputUsername?.focus();
  }

  hideModal() {
    this.modal?.classList.add('hidden');
  }

  switchMode(mode) {
    this.currentMode = mode;
    this.clearTips();
    if (mode === 'login') {
      this.tabLogin?.classList.add('active');
      this.tabRegister?.classList.remove('active');
      this.groupNickname?.classList.add('hidden');
      if (this.submitBtn) this.submitBtn.textContent = '立即登录';
    } else {
      this.tabRegister?.classList.add('active');
      this.tabLogin?.classList.remove('active');
      this.groupNickname?.classList.remove('hidden');
      if (this.submitBtn) this.submitBtn.textContent = '注册并登录';
    }
  }

  showTip(text, isSuccess = false) {
    if (!this.tipMsg) return;
    this.tipMsg.textContent = text;
    this.tipMsg.className = `auth-tip ${isSuccess ? 'success' : ''}`;
    this.tipMsg.classList.remove('hidden');
  }

  clearTips() {
    if (!this.tipMsg) return;
    this.tipMsg.textContent = '';
    this.tipMsg.classList.add('hidden');
  }

  async handleSubmit() {
    const username = this.inputUsername?.value.trim();
    const password = this.inputPassword?.value;
    const nickname = this.inputNickname?.value.trim();

    if (!username || !password) {
      this.showTip('请输入完整的账号与密码');
      return;
    }

    try {
      this.submitBtn.disabled = true;
      this.submitBtn.textContent = '提交中...';

      if (this.currentMode === 'login') {
        await authClient.login(username, password);
        this.showTip('登录成功！', true);
      } else {
        await authClient.register(username, password, nickname);
        this.showTip('注册并登录成功！', true);
      }

      this.renderAuthState();
      setTimeout(() => {
        this.hideModal();
        if (this.submitBtn) this.submitBtn.disabled = false;
      }, 500);
    } catch (err) {
      this.showTip(err.message || '网络连接失败，请确认后端已启动');
      if (this.submitBtn) {
        this.submitBtn.disabled = false;
        this.submitBtn.textContent = this.currentMode === 'login' ? '立即登录' : '注册并登录';
      }
    }
  }

  handleLogout() {
    if (confirm('确认退出当前登录的玩家账号？')) {
      authClient.logout();
      this.renderAuthState();
    }
  }
}
