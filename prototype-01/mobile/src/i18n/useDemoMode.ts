import { useEffect, useState } from "react";
import { isDemoMode } from "../lib/auth";

export function useDemoMode(): boolean {
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    let active = true;

    isDemoMode()
      .then((value) => {
        if (active) setIsDemo(value);
      })
      .catch(() => {
        if (active) setIsDemo(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return isDemo;
}
