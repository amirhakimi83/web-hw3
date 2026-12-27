/**
 * Small DOM helpers shared by all views.
 */

/* ==========================================================================
   Feedback messages
   ========================================================================== */

/**
 * Shows a feedback message inside `element`.
 * @param {HTMLElement} element
 * @param {string} text
 * @param {'success' | 'error' | 'info' | 'loading'} type
 */
export function showMessage(element, text, type = 'info') {
  element.textContent = text;
  element.className = `message message--${type}`;
  element.hidden = false;
}

export function hideMessage(element) {
  element.textContent = '';
  element.className = 'message';
  element.hidden = true;
}

/* ==========================================================================
   Form field errors
   Convention: the error element of input `#foo` has the id `foo-error`.
   ========================================================================== */

export function setFieldError(input, message) {
  const errorElement = document.getElementById(`${input.id}-error`);
  if (errorElement) {
    errorElement.textContent = message ?? '';
  }
  if (message) {
    input.setAttribute('aria-invalid', 'true');
  } else {
    input.removeAttribute('aria-invalid');
  }
}

export function clearFieldErrors(form) {
  for (const input of form.querySelectorAll('input, select')) {
    setFieldError(input, null);
  }
}

/**
 * Applies validation results to a form and focuses the first invalid field.
 * @param {Array<[HTMLInputElement, string | null]>} results
 *   pairs of [input, error message or null]
 * @returns {boolean} true when every field is valid
 */
export function applyValidation(results) {
  let firstInvalid = null;
  for (const [input, error] of results) {
    setFieldError(input, error);
    if (error && !firstInvalid) {
      firstInvalid = input;
    }
  }
  firstInvalid?.focus();
  return firstInvalid === null;
}

/** Clears a field's error as soon as the user edits it. */
export function clearErrorsOnInput(form) {
  form.addEventListener('input', (event) => {
    if (event.target.matches('input, select')) {
      setFieldError(event.target, null);
    }
  });
}

/* ==========================================================================
   Loading state
   ========================================================================== */

/**
 * Disables a button and shows a loading label while a request is running.
 * @param {HTMLButtonElement} button
 * @param {boolean} busy
 * @param {string} [busyLabel]
 */
export function setBusy(button, busy, busyLabel = 'در حال ارسال…') {
  const isBusy = button.classList.contains('is-loading');
  if (busy && !isBusy) {
    button.dataset.label = button.textContent;
    button.textContent = busyLabel;
  } else if (!busy && isBusy) {
    button.textContent = button.dataset.label;
  }
  button.disabled = busy;
  button.classList.toggle('is-loading', busy);
  button.setAttribute('aria-busy', String(busy));
}
