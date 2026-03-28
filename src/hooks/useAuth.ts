import { useAppContext } from "../contexts/AppContext";

export function useAuth() {
  const {
    user,
    isReady,
    isAuthenticated,
    signIn,
    signUp,
    signOut,
    updateProfile
  } = useAppContext();

  return {
    user,
    isReady,
    isAuthenticated,
    signIn,
    signUp,
    signOut,
    updateProfile
  };
}

