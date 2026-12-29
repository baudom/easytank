import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type TrackingStoreState = {
    allowTracking: boolean | undefined;
    _hasHydrated: boolean;
};

type TrackingStoreActions = {
    setAllowTracking: (allow: boolean) => void;
    setHasHydrated: (hydrated: boolean) => void;
};

export type TrackingStore = TrackingStoreState & TrackingStoreActions;

export const useTrackingStore = create<TrackingStore>()(
    persist(
        (set) => ({
            allowTracking: undefined,
            _hasHydrated: false,
            setAllowTracking: (allowTracking) => set({ allowTracking }),
            setHasHydrated: (_hasHydrated) => set({ _hasHydrated }),
        }),
        {
            name: "zustand_tracking",
            version: 1,
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                allowTracking: state.allowTracking,
            }),
            onRehydrateStorage: () => (state) => {
                state?.setHasHydrated(true);
            },
        },
    ),
);
