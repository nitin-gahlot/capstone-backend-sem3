import { createContext, useCallback, useContext, useRef, useState } from 'react';
import Modal from '../components/ui/Modal';

// Promise-based confirmation dialog for destructive actions:
//   const confirm = useConfirm();
//   if (await confirm({ title: 'Delete product?', message: '...', danger: true })) { ... }
const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback((options) => {
    setState({ confirmText: 'Confirm', cancelText: 'Cancel', danger: false, ...options });
    return new Promise((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = (result) => {
    resolver.current?.(result);
    resolver.current = null;
    setState(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal open={Boolean(state)} onClose={() => close(false)} title={state?.title} size="sm">
        {state?.message && <p className="text-sm text-slate-600">{state.message}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn btn-secondary" onClick={() => close(false)}>
            {state?.cancelText}
          </button>
          <button className={`btn ${state?.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => close(true)} autoFocus>
            {state?.confirmText}
          </button>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
