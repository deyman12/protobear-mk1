import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";

type MouseRef = { x: number; y: number }; // normalized -1..1

const MouseContext = createContext<MouseRef>({ x: 0, y: 0 });

export function MouseProvider({ children }: { children: ReactNode }) {
  const ref = useRef<MouseRef>({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      ref.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      ref.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return <MouseContext.Provider value={ref.current}>{children}</MouseContext.Provider>;
}

export function useMouseRef() {
  return useContext(MouseContext);
}
