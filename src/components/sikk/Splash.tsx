import { useCallback, useEffect, useState } from "react";
import intro from "@/assets/sikkdev-intro.mp4.asset.json";

export function Splash() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const finish = useCallback(() => {
    setLeaving((alreadyLeaving) => {
      if (!alreadyLeaving) window.setTimeout(() => setVisible(false), 200);
      return true;
    });
  }, []);

  useEffect(() => {
    const fallback = window.setTimeout(finish, 5000);
    return () => window.clearTimeout(fallback);
  }, [finish]);

  if (!visible) return null;
  return (
    <div aria-label="Abertura SikkDev" className={`fixed inset-0 z-[100] grid place-items-center bg-deep transition-opacity duration-200 ${leaving ? "opacity-0" : "opacity-100"}`}>
      <video src={intro.url} autoPlay muted playsInline preload="auto" onEnded={finish} onError={finish} className="h-dvh w-full object-contain" />
    </div>
  );
}
