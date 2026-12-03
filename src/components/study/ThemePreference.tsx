import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "../../astryx-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "../ui/button";
type Mode = "light" | "dark";
const Preference = createContext<{ mode: Mode; toggle: () => void }>({
  mode: "dark",
  toggle: () => {},
});
export function ThemePreference({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(() => {
    try {
      return localStorage.getItem("ielts-ui-mode") === "light"
        ? "light"
        : "dark";
    } catch {
      return "dark";
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("ielts-ui-mode", mode);
    } catch {
      /* Preference persistence must not block learning. */
    }
    const canvas = document.querySelector("[data-app-shell]");
    if (canvas)
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", getComputedStyle(canvas).backgroundColor);
  }, [mode]);
  return (
    <Preference.Provider
      value={{
        mode,
        toggle: () => setMode((v) => (v === "dark" ? "light" : "dark")),
      }}
    >
      <Theme theme={themes[defaultThemeSlug]} mode={mode}>
        {children}
      </Theme>
    </Preference.Provider>
  );
}
export function ThemeToggle() {
  const { mode, toggle } = useContext(Preference);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={
        mode === "dark" ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"
      }
      title={mode === "dark" ? "Chế độ sáng" : "Chế độ tối"}
      onClick={toggle}
    >
      {mode === "dark" ? (
        <Sun aria-hidden="true" />
      ) : (
        <Moon aria-hidden="true" />
      )}
    </Button>
  );
}
