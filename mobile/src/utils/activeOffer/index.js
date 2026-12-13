import { getData, removeData, storeData } from '../localstorage';

const KEY = 'activeOffer';

export const RESUMABLE = ['open', 'awaiting_maker', 'awaiting_taker', 'needs_refresh', 'sending'];

export const saveActiveOffer = ({ id, key, maker }) => storeData(KEY, { id, key, maker }).catch(() => {});

export const getActiveOffer = () => getData(KEY).catch(() => null);

export const clearActiveOffer = id =>
  getActiveOffer().then(saved => (!id || saved?.id === id ? removeData(KEY).catch(() => {}) : null));
