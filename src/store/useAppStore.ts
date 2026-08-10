import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppState {
    lastVisitedVersion: string | undefined;
    setLastVisitedVersion: (version: string) => void;
}

export const useAppStore = create<AppState>()(
    persist(
        (set) => ({
            lastVisitedVersion: undefined,
            setLastVisitedVersion: (lastVisitedVersion) =>
                set({ lastVisitedVersion }),
        }),
        {
            name: "zustand_app_state",
        },
    ),
);
