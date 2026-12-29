import { RefillEntry } from "@/model";

/**
 * Calculates fuel consumption in l/100km
 */
export const calculateConsumption = (
    volume: number,
    distance: number,
): number => {
    if (distance <= 0) return 0;
    return (volume / distance) * 100;
};

/**
 * Calculates cost per 100km
 */
export const calculateCostPer100km = (
    consumption: number,
    price: number,
): number => {
    return consumption * price;
};

/**
 * Calculates the percentage difference between two consumption values
 */
export const calculateTrend = (
    currentConsumption: number,
    prevConsumption: number,
): number | null => {
    if (prevConsumption <= 0) return null;
    return ((currentConsumption - prevConsumption) / prevConsumption) * 100;
};

/**
 * Validates if an imported object is a valid RefillEntry
 */
export const isValidRefillEntry = (entry: any): entry is RefillEntry => {
    return (
        entry &&
        typeof entry.id === "string" &&
        typeof entry.date === "string" &&
        typeof entry.mileage === "number" &&
        typeof entry.volume === "number" &&
        typeof entry.price === "number" &&
        typeof entry.totalPrice === "number"
    );
};

/**
 * Returns the highest recorded mileage for a given car, or null if none exists
 */
export const getLastMileageForCar = (
    log: RefillEntry[],
    carId: string,
): number | null => {
    let maxMileage: number | null = null;
    for (const entry of log) {
        if (entry.carId === carId) {
            if (maxMileage === null || entry.mileage > maxMileage) {
                maxMileage = entry.mileage;
            }
        }
    }
    return maxMileage;
};

/**
 * Validates the entire import file structure
 */
export const isValidImportData = (
    data: any,
): data is { type: string; version: number; log: RefillEntry[] } => {
    return (
        data &&
        data.type === "easytank-refill-log" &&
        Array.isArray(data.log) &&
        data.log.every(isValidRefillEntry)
    );
};
