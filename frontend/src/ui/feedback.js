import Swal from 'sweetalert2';

import { snack } from './snackbar';

/* Small bottom-left snackbar. icon: success | error | warning | info */
export const notify = (title, icon = 'success', message) => snack({ title, type: icon, message });

/* Confirmation dialog for every state-changing action. Returns true when confirmed. */
export async function confirm({ title, text, ok = 'Confirm', danger = false, icon }) {
  const r = await Swal.fire({
    title, text, icon: icon || (danger ? 'warning' : 'info'),
    iconHtml: !icon && !danger ? '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>' : undefined,
    showCancelButton: true, confirmButtonText: ok, cancelButtonText: 'Cancel',
    confirmButtonColor: danger ? '#DC2626' : '#6C47FF', reverseButtons: true, focusCancel: danger,
  });
  return r.isConfirmed;
}

/* Run an action; show a success toast or the error message. Returns the result or undefined. */
export async function run(fn, success) {
  try {
    const out = await fn();
    if (success) notify(typeof success === 'function' ? success(out) : success);
    return out ?? true;
  } catch (e) {
    Swal.fire({ icon: 'error', title: 'Could not complete', text: e.message });
    return undefined;
  }
}
