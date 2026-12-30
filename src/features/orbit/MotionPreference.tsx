import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { MotionConfig } from "motion/react";

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribe(notify: () => void) {
  const media = matchMedia(motionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

const Preference = createContext(false);
export const useOrbitMotion = () => ({ reduced: useContext(Preference) });

export function MotionPreference({ children }: { children: ReactNode }) {
  const reduced = useSyncExternalStore(subscribe, () => matchMedia(motionQuery).matches, () => false);
  return <Preference.Provider value={reduced}>
    <MotionConfig reducedMotion="user">{children}</MotionConfig>
  </Preference.Provider>;
}
