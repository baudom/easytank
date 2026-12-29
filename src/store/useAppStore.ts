import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type AppStoreState = {
    lastVisitedVersion: string | undefined;
    _hasHydrated: boolean;
    hasMigrated: boolean;
};

type AppStoreActions = {
    setLastVisitedVersion: (version: string) => void;
    setHasHydrated: (hydrated: boolean) => void;
    setHasMigrated: (migrated: boolean) => void;
};

export type AppStore = AppStoreState & AppStoreActions;

export const useAppStore = create<AppStore>()(
    persist(
        (set) => ({
            lastVisitedVersion: undefined,
            _hasHydrated: false,
            hasMigrated: false,
            setLastVisitedVersion: (lastVisitedVersion) =>
                set({ lastVisitedVersion }),
            setHasHydrated: (_hasHydrated) => set({ _hasHydrated }),
            setHasMigrated: (hasMigrated) => set({ hasMigrated }),
        }),
        {
            name: "zustand_app_state",
            version: 1,
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                lastVisitedVersion: state.lastVisitedVersion,
            }),
            onRehydrateStorage: () => (state) => {
                state?.setHasHydrated(true);
            },
        },
    ),
);
