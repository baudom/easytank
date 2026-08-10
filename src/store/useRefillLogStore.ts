import { create } from "zustand";
import { persist } from "zustand/middleware";
import { RefillEntry } from "@/model";

interface RefillLogState {
    log: RefillEntry[];
    setLog: (log: RefillEntry[]) => void;
    addEntry: (entry: RefillEntry) => void;
    updateEntry: (entry: RefillEntry) => void;
    deleteEntry: (id: string) => void;
    clearLog: () => void;
}

export const useRefillLogStore = create<RefillLogState>()(
    persist(
        (set) => ({
            log: [],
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
            clearLog: () => set({ log: [] }),
        }),
        {
            name: "zustand_refill_log",
        },
    ),
);
