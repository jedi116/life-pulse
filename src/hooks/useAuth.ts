import { useAppContext } from "../contexts/AppContext";

export function useAuth() {
  const {
    user,
    isReady,
    isAuthenticated,
    blockingError,
    signIn,
    signUp,
    signOut,
    updateProfile
  } = useAppContext();

  return {
    user,
    isReady,
    isAuthenticated,
    blockingError,
    signIn,
    signUp,
    signOut,
    updateProfile
  };
}
