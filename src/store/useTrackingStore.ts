import { create } from "zustand";
import { persist } from "zustand/middleware";

interface TrackingState {
    allowTracking: boolean | undefined;
    setAllowTracking: (allow: boolean) => void;
}

export const useTrackingStore = create<TrackingState>()(
    persist(
        (set) => ({
            allowTracking: undefined,
            setAllowTracking: (allowTracking) => set({ allowTracking }),
        }),
        {
            name: "zustand_tracking",
        },
    ),
);
