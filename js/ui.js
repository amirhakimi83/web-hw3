/**
 * Small DOM helpers shared by all views.
 */

/**
 * Shows a feedback message inside `element`.
 * @param {HTMLElement} element
 * @param {string} text
 * @param {'success' | 'error' | 'info'} type
 */
export function showMessage(element, text, type = 'info') {
  element.textContent = text;
  element.className = `message message--${type}`;
  element.hidden = false;
}

export function hideMessage(element) {
  element.textContent = '';
  element.hidden = true;
}
