import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CarConfiguration } from "@/model";
import { generateId } from "@/helper/id";

export const DEFAULT_CAR: CarConfiguration = {
    id: generateId(),
    name: "Mein Auto",
    inclusiveReturnTravel: true,
};

interface CarState {
    cars: CarConfiguration[];
    activeCarId: string;
    modalOpened: boolean;
    setCars: (cars: CarConfiguration[]) => void;
    setActiveCarId: (id: string) => void;
    addCar: (config: Omit<CarConfiguration, "id">) => void;
    updateCar: (config: CarConfiguration) => void;
    deleteCar: (id: string) => void;
    showModal: () => void;
    hideModal: () => void;
}

export const useCarStore = create<CarState>()(
    persist(
        (set) => ({
            cars: [],
            activeCarId: DEFAULT_CAR.id,
            modalOpened: false,
            setCars: (cars) => set({ cars }),
            setActiveCarId: (activeCarId) => set({ activeCarId }),
            showModal: () => set({ modalOpened: true }),
            hideModal: () => set({ modalOpened: false }),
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
                        // If it doesn't exist (e.g. editing default car for the first time), add it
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
                        state.activeCarId === id && newCars.length > 0
                            ? newCars[0].id
                            : state.activeCarId;
                    return {
                        cars: newCars,
                        activeCarId: nextActiveCarId,
                    };
                });
            },
        }),
        {
            name: "zustand_cars",
            partialize: (state) => ({
                cars: state.cars,
                activeCarId: state.activeCarId,
            }),
        },
    ),
);

export const useActiveCar = () => {
    return useCarStore((state) => {
        const car = state.cars.find((c) => c.id === state.activeCarId);
        if (car) return car;

        if (state.cars.length > 0) return state.cars[0];

        return DEFAULT_CAR;
    });
};
