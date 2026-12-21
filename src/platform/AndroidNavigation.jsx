import React, { useContext, useLayoutEffect, useMemo, useRef, useState, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { UNSAFE_NavigationContext, useLocation, useNavigate } from 'react-router-dom';
import { onBackButtonPress } from '@tauri-apps/api/app';
import { isAndroid } from './android';

import { BackContext } from './androidBack';

function AndroidCoordinator({ children }) {
  const navigation = useContext(UNSAFE_NavigationContext);
  const location = useLocation();
  const navigate = useNavigate();
  const overlays = useRef([]);
  const [count, setCount] = useState(0);
  const queue = useRef(Promise.resolve());
  const currentBack = useRef(null);
  const register = useMemo(() => (callback, rank) => {
    const entry = { callback, rank };
    overlays.current.push(entry);
    setCount(overlays.current.length);
    return () => {
      overlays.current = overlays.current.filter(item => item !== entry);
      setCount(overlays.current.length);
    };
  }, []);
  const nativeNavigation = useMemo(() => ({
    ...navigation,
    navigator: {
      ...navigation.navigator,
      push: (to, state, options) => {
        const nested = ['/privacy', '/terms', '/changelog'].includes(to.pathname);
        const parent = location.pathname + location.search + location.hash;
        const parents = [...(location.state?.androidParents || []), parent];
        const ancestor = parents.findIndex(path => path.split(/[?#]/)[0] === to.pathname);
        const androidParents = ancestor >= 0 ? parents.slice(0, ancestor) : parents;
        navigation.navigator.replace(to, nested ? { ...state, androidParents } : state, options);
      },
    },
  }), [navigation, location]);

  useLayoutEffect(() => {
    currentBack.current = () => {
      const top = overlays.current.reduce((best, item) =>
        !best || item.rank >= best.rank ? item : best, null);
      if (top) top.callback();
      else if (location.pathname !== '/') {
        const parents = location.state?.androidParents || [];
        navigate(parents.at(-1) || '/', { replace: true, state: { androidParents: parents.slice(0, -1) } });
      }
    };
  }, [location, navigate]);

  useEffect(() => {
    const handleEscape = event => {
      if (event.key !== 'Escape' || overlays.current.length === 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      flushSync(() => currentBack.current());
    };
    window.addEventListener('keydown', handleEscape, true);
    return () => window.removeEventListener('keydown', handleEscape, true);
  }, []);

  const active = count > 0 || location.pathname !== '/';
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let listener;
    queue.current = queue.current.then(async () => {
      if (!cancelled) listener = await onBackButtonPress(() => {
        if (!cancelled) flushSync(() => currentBack.current());
      });
    }).catch(error => console.error('Android Back registration failed', error));
    return () => {
      cancelled = true;
      queue.current = queue.current.then(() => listener?.unregister())
        .catch(error => console.error('Android Back cleanup failed', error));
    };
  }, [active]);

  return (
    <UNSAFE_NavigationContext.Provider value={nativeNavigation}>
      <BackContext.Provider value={register}>{children}</BackContext.Provider>
    </UNSAFE_NavigationContext.Provider>
  );
}

export default function AndroidNavigation({ children }) {
  return isAndroid ? <AndroidCoordinator>{children}</AndroidCoordinator> : children;
}
