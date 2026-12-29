import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { RefillEntry } from "@/model";

type RefillLogStoreState = {
    log: RefillEntry[];
    _hasHydrated: boolean;
};

type RefillLogStoreActions = {
    setLog: (log: RefillEntry[]) => void;
    addEntry: (entry: RefillEntry) => void;
    updateEntry: (entry: RefillEntry) => void;
    deleteEntry: (id: string) => void;
    deleteEntriesByCarId: (carId: string) => void;
    replaceCarEntries: (carId: string, entries: RefillEntry[]) => void;
    clearLog: () => void;
    setHasHydrated: (hydrated: boolean) => void;
};

export type RefillLogStore = RefillLogStoreState & RefillLogStoreActions;

export const useRefillLogStore = create<RefillLogStore>()(
    persist(
        (set) => ({
            log: [],
            _hasHydrated: false,
            setLog: (log) => set({ log }),
            addEntry: (entry) =>
                set((state) => ({ log: [...state.log, entry] })),
            updateEntry: (entry) =>
                set((state) => ({
                    log: state.log.map((e) => (e.id === entry.id ? entry : e)),
                })),
            deleteEntry: (id) =>
                set((state) => ({
                    log: state.log.filter((e) => e.id !== id),
                })),
            deleteEntriesByCarId: (carId) =>
                set((state) => ({
                    log: state.log.filter((e) => e.carId !== carId),
                })),
            replaceCarEntries: (carId, entries) =>
                set((state) => ({
                    log: [
                        ...state.log.filter((e) => e.carId !== carId),
                        ...entries,
                    ],
                })),
            clearLog: () => set({ log: [] }),
            setHasHydrated: (_hasHydrated) => set({ _hasHydrated }),
        }),
        {
            name: "zustand_refill_log",
            version: 1,
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                log: state.log,
            }),
            onRehydrateStorage: () => (state) => {
                state?.setHasHydrated(true);
            },
        },
    ),
);
