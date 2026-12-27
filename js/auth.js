/**
 * Authentication view: register (POST /users) and login (POST /login) forms.
 */
import { registerUser, login } from './api.js';
import { saveSession } from './session.js';
import { errorMessage } from './errors.js';
import { validateUsername, validatePassword } from './validation.js';
import {
  showMessage,
  hideMessage,
  applyValidation,
  clearErrorsOnInput,
  clearFieldErrors,
  setBusy,
} from './ui.js';

/**
 * @param {{ onLogin: () => void }} callbacks
 *   onLogin runs after a successful login, once the session is saved.
 */
export function initAuthView({ onLogin }) {
  const tabs = {
    login: document.getElementById('tab-login'),
    register: document.getElementById('tab-register'),
  };
  const forms = {
    login: document.getElementById('login-form'),
    register: document.getElementById('register-form'),
  };
  const messages = {
    login: document.getElementById('login-message'),
    register: document.getElementById('register-message'),
  };

  function selectTab(name) {
    for (const key of Object.keys(tabs)) {
      const isSelected = key === name;
      tabs[key].setAttribute('aria-selected', String(isSelected));
      forms[key].hidden = !isSelected;
    }
  }

  tabs.login.addEventListener('click', () => selectTab('login'));
  tabs.register.addEventListener('click', () => selectTab('register'));
  clearErrorsOnInput(forms.login);
  clearErrorsOnInput(forms.register);

  /** Reads and validates the username/password fields of `form`. */
  function readCredentials(form) {
    const { username, password } = form.elements;
    const credentials = {
      username: username.value.trim(),
      password: password.value,
    };
    const isValid = applyValidation([
      [username, validateUsername(credentials.username)],
      [password, validatePassword(credentials.password)],
    ]);
    return isValid ? credentials : null;
  }

  /* ---------------------------- Register ---------------------------- */
  forms.register.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideMessage(messages.register);

    const credentials = readCredentials(forms.register);
    if (!credentials) {
      return;
    }

    const submitButton = forms.register.querySelector('[type="submit"]');
    setBusy(submitButton, true, 'در حال ثبت‌نام…');
    try {
      const user = await registerUser(credentials.username, credentials.password);
      forms.register.reset();

      // Move to the login tab with the new username filled in.
      selectTab('login');
      forms.login.elements.username.value = user.username;
      forms.login.elements.password.focus();
      showMessage(
        messages.login,
        `ثبت‌نام کاربر «${user.username}» با شناسهٔ ${user.id} انجام شد. اکنون وارد شوید.`,
        'success',
      );
    } catch (error) {
      showMessage(messages.register, errorMessage(error), 'error');
    } finally {
      setBusy(submitButton, false);
    }
  });

  /* ------------------------------ Login ----------------------------- */
  forms.login.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideMessage(messages.login);

    const credentials = readCredentials(forms.login);
    if (!credentials) {
      return;
    }

    const submitButton = forms.login.querySelector('[type="submit"]');
    setBusy(submitButton, true, 'در حال ورود…');
    try {
      const result = await login(credentials.username, credentials.password);
      saveSession({
        token: result.access_token,
        expiresIn: result.expires_in,
        username: credentials.username,
      });
      forms.login.reset();
      onLogin();
    } catch (error) {
      showMessage(
        messages.login,
        errorMessage(error, { 401: 'نام کاربری یا گذرواژه اشتباه است.' }),
        'error',
      );
    } finally {
      setBusy(submitButton, false);
    }
  });

  return {
    /**
     * Switches to the login tab, optionally showing a message
     * (e.g. after logout or an expired session).
     */
    showLogin(message, type = 'info') {
      selectTab('login');
      clearFieldErrors(forms.login);
      if (message) {
        showMessage(messages.login, message, type);
      } else {
        hideMessage(messages.login);
      }
    },
  };
}
