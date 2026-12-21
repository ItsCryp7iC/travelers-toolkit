import { createContext, useCallback, useContext, useLayoutEffect, useRef } from 'react';

import { isAndroid } from './android';

export const BackContext = createContext(null);
const priority = { drawer: 1, modal: 2, popover: 3, confirmation: 4 };

export function useAndroidBack(active, onBack, layer = 'modal') {
  const register = useContext(BackContext);
  const callback = useRef(onBack);
  useLayoutEffect(() => { callback.current = onBack; }, [onBack]);
  useLayoutEffect(() => {
    if (active && register) return register(() => callback.current(), priority[layer]);
  }, [active, register, layer]);
}

export function useAndroidEditorBack(active, onClose, dirty) {
  const requestDiscard = useCallback((action, hasChanges = dirty) => {
    if (!isAndroid || !hasChanges || window.confirm('Discard unsaved changes?')) action?.();
  }, [dirty]);
  const requestClose = useCallback(() => requestDiscard(onClose), [requestDiscard, onClose]);
  useAndroidBack(active, requestClose);
  return { requestClose, requestDiscard };
}
