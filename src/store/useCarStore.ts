import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { CarConfiguration } from "@/model";
import { generateId } from "@/helper/id";
import { useRefillLogStore } from "@/store/useRefillLogStore";

export const DEFAULT_CAR_ID = "__default__";

export const DEFAULT_CAR: CarConfiguration = {
    id: DEFAULT_CAR_ID,
    name: "",
    inclusiveReturnTravel: true,
};

type CarStoreState = {
    cars: CarConfiguration[];
    activeCarId: string;
    modalOpened: boolean;
    _hasHydrated: boolean;
};

type CarStoreActions = {
    setCars: (cars: CarConfiguration[]) => void;
    setActiveCarId: (id: string) => void;
    addCar: (config: Omit<CarConfiguration, "id">) => void;
    updateCar: (config: CarConfiguration) => void;
    deleteCar: (id: string) => void;
    showModal: () => void;
    hideModal: () => void;
    setHasHydrated: (hydrated: boolean) => void;
};

export type CarStore = CarStoreState & CarStoreActions;

export const selectActiveCar = (
    state: Pick<CarStore, "cars" | "activeCarId">,
): CarConfiguration => {
    const car = state.cars.find((c) => c.id === state.activeCarId);
    if (car) return car;
    if (state.cars.length > 0) return state.cars[0];
    return DEFAULT_CAR;
};

export const useCarStore = create<CarStore>()(
    persist(
        (set) => ({
            cars: [],
            activeCarId: DEFAULT_CAR_ID,
            modalOpened: false,
            _hasHydrated: false,
            setCars: (cars) => set({ cars }),
            setActiveCarId: (activeCarId) => set({ activeCarId }),
            showModal: () => set({ modalOpened: true }),
            hideModal: () => set({ modalOpened: false }),
            setHasHydrated: (_hasHydrated) => set({ _hasHydrated }),
            addCar: (config) => {
                const newCar: CarConfiguration = {
                    ...config,
                    id: generateId(),
                };
                set((state) => ({
                    cars: [...state.cars, newCar],
                    activeCarId: newCar.id,
                }));
            },
            updateCar: (config) => {
                set((state) => {
                    const exists = state.cars.some((c) => c.id === config.id);

                    if (!exists) {
                        const newCar = { ...config, id: generateId() };
                        return {
                            cars: [...state.cars, newCar],
                            activeCarId: newCar.id,
                        };
                    }

                    return {
                        cars: state.cars.map((c) =>
                            c.id === config.id ? config : c,
                        ),
                    };
                });
            },
            deleteCar: (id) => {
                set((state) => {
                    const newCars = state.cars.filter((c) => c.id !== id);
                    const nextActiveCarId =
                        state.activeCarId === id
                            ? (newCars[0]?.id ?? DEFAULT_CAR_ID)
                            : state.activeCarId;
                    return {
                        cars: newCars,
                        activeCarId: nextActiveCarId,
                    };
                });
                useRefillLogStore.getState().deleteEntriesByCarId(id);
            },
        }),
        {
            name: "zustand_cars",
            version: 1,
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                cars: state.cars,
                activeCarId: state.activeCarId,
            }),
            onRehydrateStorage: () => (state) => {
                state?.setHasHydrated(true);
            },
        },
    ),
);

export const useActiveCar = () => useCarStore(selectActiveCar);
