import { useSyncExternalStore } from "react";

function subscribe(listener) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}

const isVisible = () => document.visibilityState === "visible";
const isServerVisible = () => true;

export function useStageMotion(active, paused) {
  const visible = useSyncExternalStore(subscribe, isVisible, isServerVisible);
  return active && !paused && visible;
}
