import { createContext, useContext } from "react";

/**
 * Shell context — sections render inside two different shells (the OS app
 * windows and the classic scroll page). Embedded sections skip their
 * page-scale headers (the window title bar already names the app).
 */

const ShellContext = createContext<{ embedded: boolean }>({ embedded: false });

export const ShellProvider = ShellContext.Provider;

export function useShell(): { embedded: boolean } {
  return useContext(ShellContext);
}
