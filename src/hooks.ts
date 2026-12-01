import {useSyncExternalStore} from 'react';
import {getSnap, subscribe} from './core';

export const useSnap = () => useSyncExternalStore(subscribe, getSnap);
