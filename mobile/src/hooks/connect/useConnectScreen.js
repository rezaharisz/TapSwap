import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { connect } from '../../redux/WalletReducer';

export const useConnectScreen = () => {
  const dispatch = useDispatch();
  const isConnecting = useSelector(state => state.wallet.isConnecting);
  const availability = useSelector(state => state.wallet.availability);

  const onConnect = useCallback(() => {
    if (!isConnecting) dispatch(connect());
  }, [dispatch, isConnecting]);

  return { isConnecting, noWallet: availability === 'none', onConnect };
};
