import { useState, useEffect } from "react";

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const ua = navigator.userAgent;
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
      const hasTouchScreen = navigator.maxTouchPoints > 0 || ('ontouchstart' in window);
      setIsMobile(isMobileUA && hasTouchScreen);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  return isMobile;
}
