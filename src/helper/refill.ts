import dayjs from "dayjs";
import { CarConfiguration, RefillEntry } from "@/model";
import { generateId } from "@/helper/id";

export type OverallRefillStats = {
    averageConsumption: number;
    averageCostPer100km: number;
    totalDistance: number;
    totalSpent: number;
    entryCount: number;
};

export type RefillLogExportV2 = {
    type: "easytank-refill-log";
    version: 2;
    exportedAt: string;
    activeCarId: string;
    cars: CarConfiguration[];
    log: RefillEntry[];
};

export type ParsedImportData =
    | {
          version: 2;
          cars: CarConfiguration[];
          activeCarId: string;
          log: RefillEntry[];
      }
    | {
          version: 1;
          log: RefillEntry[];
      };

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
 * Calculates overall refill stats from a log sorted newest -> oldest
 */
export const calculateOverallStats = (
    sortedLog: RefillEntry[],
): OverallRefillStats | null => {
    if (sortedLog.length < 2) return null;

    const totalDistance =
        sortedLog[0].mileage - sortedLog[sortedLog.length - 1].mileage;
    if (totalDistance <= 0) return null;

    let consumedVolume = 0;
    let totalBurnedCost = 0;

    for (let i = 0; i < sortedLog.length - 1; i++) {
        consumedVolume += sortedLog[i].volume;
        totalBurnedCost += sortedLog[i].volume * sortedLog[i + 1].price;
    }

    const totalSpent = sortedLog.reduce(
        (sum, entry) => sum + entry.totalPrice,
        0,
    );

    return {
        averageConsumption: (consumedVolume / totalDistance) * 100,
        averageCostPer100km: (totalBurnedCost / totalDistance) * 100,
        totalDistance,
        totalSpent,
        entryCount: sortedLog.length,
    };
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
 * Builds a complete multi-car backup export payload (v2)
 */
export const buildExportData = (
    cars: CarConfiguration[],
    activeCarId: string,
    log: RefillEntry[],
): RefillLogExportV2 => ({
    type: "easytank-refill-log",
    version: 2,
    exportedAt: new Date().toISOString(),
    activeCarId,
    cars,
    log,
});

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const isFinitePositive = (value: unknown): value is number =>
    typeof value === "number" && Number.isFinite(value) && value > 0;

const parseOptionalPositiveNumber = (
    value: unknown,
    allowZeroAsUndefined = false,
): { valid: true; value: number | undefined } | { valid: false } => {
    if (value === undefined || value === null) {
        return { valid: true, value: undefined };
    }
    if (allowZeroAsUndefined && value === 0) {
        return { valid: true, value: undefined };
    }
    if (isFinitePositive(value)) {
        return { valid: true, value };
    }
    return { valid: false };
};

const sanitizeCarConfiguration = (raw: unknown): CarConfiguration | null => {
    if (!isPlainObject(raw)) return null;

    if (typeof raw.id !== "string" || raw.id.trim().length === 0) return null;
    if (typeof raw.name !== "string" || raw.name.trim().length === 0) {
        return null;
    }

    let inclusiveReturnTravel = true;
    if (raw.inclusiveReturnTravel !== undefined) {
        if (typeof raw.inclusiveReturnTravel !== "boolean") return null;
        inclusiveReturnTravel = raw.inclusiveReturnTravel;
    }

    const averageConsumption = parseOptionalPositiveNumber(
        raw.averageConsumption100Km,
    );
    const refillVolume = parseOptionalPositiveNumber(raw.refillVolume);
    const rydFuelDiscount = parseOptionalPositiveNumber(
        raw.rydFuelDiscount,
        true,
    );

    if (
        !averageConsumption.valid ||
        !refillVolume.valid ||
        !rydFuelDiscount.valid
    ) {
        return null;
    }

    return {
        id: raw.id,
        name: raw.name.trim(),
        inclusiveReturnTravel,
        ...(averageConsumption.value !== undefined && {
            averageConsumption100Km: averageConsumption.value,
        }),
        ...(refillVolume.value !== undefined && {
            refillVolume: refillVolume.value,
        }),
        ...(rydFuelDiscount.value !== undefined && {
            rydFuelDiscount: rydFuelDiscount.value,
        }),
    };
};

const sanitizeRefillEntry = (
    raw: unknown,
): (Omit<RefillEntry, "id" | "carId"> & { carId?: string }) | null => {
    if (!isPlainObject(raw)) return null;

    if (typeof raw.date !== "string" || !dayjs(raw.date).isValid()) {
        return null;
    }
    if (
        typeof raw.mileage !== "number" ||
        !Number.isFinite(raw.mileage) ||
        raw.mileage < 0
    ) {
        return null;
    }
    if (!isFinitePositive(raw.volume)) return null;
    if (!isFinitePositive(raw.price)) return null;
    if (!isFinitePositive(raw.totalPrice)) return null;

    if (
        raw.carId !== undefined &&
        (typeof raw.carId !== "string" || raw.carId.trim().length === 0)
    ) {
        return null;
    }

    return {
        date: dayjs(raw.date).format("YYYY-MM-DD"),
        mileage: raw.mileage,
        volume: raw.volume,
        price: raw.price,
        totalPrice: raw.totalPrice,
        ...(typeof raw.carId === "string" && { carId: raw.carId }),
    };
};

/**
 * Validates and sanitizes v2 multi-car backups and legacy v1 single-car exports.
 * Regenerates IDs on import to prevent cross-car/duplicate ID collisions.
 */
export const parseImportData = (
    data: unknown,
    fallbackCarId: string,
): ParsedImportData | null => {
    if (!isPlainObject(data) || data.type !== "easytank-refill-log") {
        return null;
    }

    if (data.version === 2) {
        if (
            !Array.isArray(data.cars) ||
            data.cars.length === 0 ||
            !Array.isArray(data.log)
        ) {
            return null;
        }

        const carIdMap = new Map<string, string>();
        const cars: CarConfiguration[] = [];

        for (const rawCar of data.cars) {
            const sanitizedCar = sanitizeCarConfiguration(rawCar);
            if (!sanitizedCar || carIdMap.has(sanitizedCar.id)) {
                return null;
            }
            const nextId = generateId();
            carIdMap.set(sanitizedCar.id, nextId);
            cars.push({ ...sanitizedCar, id: nextId });
        }

        const log: RefillEntry[] = [];
        for (const rawEntry of data.log) {
            const sanitizedEntry = sanitizeRefillEntry(rawEntry);
            if (!sanitizedEntry || !sanitizedEntry.carId) return null;
            const remappedCarId = carIdMap.get(sanitizedEntry.carId);
            if (!remappedCarId) return null;

            log.push({
                id: generateId(),
                carId: remappedCarId,
                date: sanitizedEntry.date,
                mileage: sanitizedEntry.mileage,
                volume: sanitizedEntry.volume,
                price: sanitizedEntry.price,
                totalPrice: sanitizedEntry.totalPrice,
            });
        }

        const mappedActiveCarId =
            typeof data.activeCarId === "string"
                ? carIdMap.get(data.activeCarId)
                : undefined;

        return {
            version: 2,
            cars,
            activeCarId: mappedActiveCarId ?? cars[0].id,
            log,
        };
    }

    if (data.version === 1 || data.version === undefined) {
        if (!Array.isArray(data.log)) return null;

        const log: RefillEntry[] = [];
        for (const rawEntry of data.log) {
            const sanitizedEntry = sanitizeRefillEntry(rawEntry);
            if (!sanitizedEntry) return null;

            log.push({
                id: generateId(),
                carId: fallbackCarId,
                date: sanitizedEntry.date,
                mileage: sanitizedEntry.mileage,
                volume: sanitizedEntry.volume,
                price: sanitizedEntry.price,
                totalPrice: sanitizedEntry.totalPrice,
            });
        }

        return {
            version: 1,
            log,
        };
    }

    return null;
};
