/* One theme for every SweetAlert in the project: animated entry/exit, an accent
   colour that follows the alert's icon (success, error, warning, info, question),
   gradient buttons and slide-in toasts. Existing Swal.fire(...) calls need no change. */
import Swal from 'sweetalert2';
import '../styles/swal.css';
import { snack } from './snackbar';

const CLASSES = {
  container: 'agn-container',
  popup: 'agn-popup',
  title: 'agn-title',
  htmlContainer: 'agn-text',
  actions: 'agn-actions',
  confirmButton: 'agn-btn agn-btn-confirm',
  cancelButton: 'agn-btn agn-btn-cancel',
  denyButton: 'agn-btn agn-btn-deny',
  input: 'agn-input',
  inputLabel: 'agn-input-label',
  validationMessage: 'agn-validation',
  timerProgressBar: 'agn-progress',
  icon: 'agn-icon',
};
const TONE = { success: '#16A34A', error: '#DC2626', warning: '#D97706', info: '#6C47FF', question: '#7C3AED' };
const RED = /^#?(dc2626|ef4444|d32f2f|b91c1c|f44336)$/i;

/* Caller options → themed options (red confirm colour = destructive action). */
function themed(params) {
  if (!params || typeof params !== 'object') return params;
  const danger = RED.test(String(params.confirmButtonColor || '').trim());
  const tone = params.icon || (params.toast ? 'success' : 'info');
  const userOpen = params.didOpen;
  return {
    iconColor: TONE[danger ? 'error' : tone],
    ...(params.toast ? { backdrop: false } : {}),
    ...params,
    // Every toast: bottom-right, wider (CSS) and on screen a little longer
    ...(params.toast ? { position: 'bottom-end', timer: Math.max(Number(params.timer) || 0, 3500) } : {}),
    customClass: { ...CLASSES, ...(danger ? { confirmButton: 'agn-btn agn-btn-confirm agn-danger' } : {}), ...(params.customClass || {}) },
    didOpen: (popup, ...rest) => {
      popup.dataset.tone = danger ? 'error' : tone;
      userOpen?.(popup, ...rest);
    },
  };
}

if (!Swal.__agnThemed) {
  Swal.__agnThemed = true;
  const origMixin = Swal.mixin;
  const Base = origMixin.call(Swal, {
    buttonsStyling: false,
    reverseButtons: true,
    backdrop: 'rgba(20,12,40, .55)',
    showClass: { popup: 'agn-in', backdrop: 'swal2-backdrop-show' },
    hideClass: { popup: 'agn-out', backdrop: 'swal2-backdrop-hide' },
  });
  // Swal.fire(...) and Sub.fire(...) both go through the theme
  Swal.fire = function fire(...args) {
    const Cls = this === Swal ? Base : this;
    if (args.length > 1 || typeof args[0] !== 'object') {
      const [title, html, icon] = args;
      return new Cls(themed({ title, html, icon }));
    }
    return new Cls(themed(args[0]));
  };
  // Swal.mixin({...}) builds on the themed base; the mixin's own options get themed too
  Swal.mixin = function mixin(params) {
    if (params?.toast) {
      // Toasts use the app's own snackbar (bottom-left)
      return { fire: (p = {}) => { snack({ type: p.icon || params.icon || 'success', title: p.title || params.title || '', message: p.text || '' }); return Promise.resolve({ isConfirmed: false, isDismissed: true }); } };
    }
    const parent = this === Swal ? Base : this;
    return origMixin.call(parent, themed(params));
  };
}

export default Swal;
