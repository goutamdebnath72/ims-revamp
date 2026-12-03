"use client";

import * as React from "react";

export interface SettingsContextValue {
  isSpellcheckEnabled: boolean;
  toggleSpellcheck: () => void;
}

export const SettingsContext = React.createContext<SettingsContextValue>({
  isSpellcheckEnabled: false,
  toggleSpellcheck: () => {},
});

export default function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [isSpellcheckEnabled, setIsSpellcheckEnabled] = React.useState(false);

  React.useEffect(() => {
    try {
      const savedSetting = localStorage.getItem("spellcheckEnabled");
      if (savedSetting !== null) {
        setIsSpellcheckEnabled(Boolean(JSON.parse(savedSetting)));
      }
    } catch (error) {
      console.error("Could not read spellcheck setting from localStorage", error);
    }
  }, []);

  const toggleSpellcheck = () => {
    setIsSpellcheckEnabled((currentState) => {
      const newState = !currentState;
      try {
        localStorage.setItem("spellcheckEnabled", JSON.stringify(newState));
      } catch (error) {
        console.error("Could not save spellcheck setting to localStorage", error);
      }
      return newState;
    });
  };

  return (
    <SettingsContext.Provider value={{ isSpellcheckEnabled, toggleSpellcheck }}>
      {children}
    </SettingsContext.Provider>
  );
}
