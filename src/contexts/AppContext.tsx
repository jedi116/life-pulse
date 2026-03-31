import React, { useContext } from "react";

import { AppContext } from "./appContextShared";
import { LiveAppProvider } from "./LiveAppProvider";
import { LocalAppProvider } from "./LocalAppProvider";
import { isLiveBackendEnabled } from "../lib/runtimeConfig";

export function AppProvider({ children }: React.PropsWithChildren) {
  if (isLiveBackendEnabled()) {
    return <LiveAppProvider>{children}</LiveAppProvider>;
  }

  return <LocalAppProvider>{children}</LocalAppProvider>;
}

export function useAppContext() {
  return useContext(AppContext);
}
