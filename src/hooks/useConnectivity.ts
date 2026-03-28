import { useEffect } from "react";
import NetInfo from "@react-native-community/netinfo";

import { useAppContext } from "../contexts/AppContext";

export function useConnectivity() {
  const { isOnline, setConnectivity } = useAppContext();

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setConnectivity(Boolean(state.isConnected && state.isInternetReachable !== false));
    });

    return unsubscribe;
  }, [setConnectivity]);

  return isOnline;
}

