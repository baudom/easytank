"use client";

import { useEffect, useRef, useState } from "react";
import { useCarStore } from "@/store/useCarStore";
import { useStationStore } from "@/store/useStationStore";
import { useRefillLogStore } from "@/store/useRefillLogStore";
import { useTrackingStore } from "@/store/useTrackingStore";
import { useAppStore } from "@/store/useAppStore";
import { generateId } from "@/helper/id";
import {
    LS_ACTIVE_CAR_ID_KEY,
    LS_ALLOW_TRACKING_OLD,
    LS_CAR_CONFIGURATION_KEY,
    LS_CARS_KEY,
    LS_LAST_VISITED_VERSION,
    LS_REFILL_LOG,
    LS_STATION_CONFIGURATION_KEY,
    LS_TRACKING_AGREEMENT,
} from "@/model/constants";
import { CarConfiguration, RefillEntry, StationFilter } from "@/model";
import { useTranslations } from "next-intl";

const safeParseJson = <T,>(raw: string): T | null => {
    try {
        return JSON.parse(raw) as T;
    } catch {
        return null;
    }
};

const areAllStoresHydrated = () =>
    useCarStore.persist.hasHydrated() &&
    useStationStore.persist.hasHydrated() &&
    useRefillLogStore.persist.hasHydrated() &&
    useTrackingStore.persist.hasHydrated() &&
    useAppStore.persist.hasHydrated();

export const ZustandMigration = () => {
    const t = useTranslations();
    const [storesHydrated, setStoresHydrated] = useState(false);
    const hasRunRef = useRef(false);

    useEffect(() => {
        const checkHydration = () => {
            if (areAllStoresHydrated()) {
                setStoresHydrated(true);
            }
        };

        const unsubscribers = [
            useCarStore.persist.onFinishHydration(checkHydration),
            useStationStore.persist.onFinishHydration(checkHydration),
            useRefillLogStore.persist.onFinishHydration(checkHydration),
            useTrackingStore.persist.onFinishHydration(checkHydration),
            useAppStore.persist.onFinishHydration(checkHydration),
        ];

        checkHydration();

        return () => {
            unsubscribers.forEach((unsub) => unsub());
        };
    }, []);

    useEffect(() => {
        if (!storesHydrated || hasRunRef.current) return;
        hasRunRef.current = true;

        try {
            const carStore = useCarStore.getState();
            const refillLogStore = useRefillLogStore.getState();
            const stationStore = useStationStore.getState();
            const trackingStore = useTrackingStore.getState();
            const appStore = useAppStore.getState();

            // 1. Cars Migration
            const oldCarsStr = localStorage.getItem(LS_CARS_KEY);
            const oldActiveIdStr = localStorage.getItem(LS_ACTIVE_CAR_ID_KEY);
            const oldSingleCarStr = localStorage.getItem(
                LS_CAR_CONFIGURATION_KEY,
            );

            let currentCars = carStore.cars;
            let currentActiveCarId = carStore.activeCarId;

            if (currentCars.length === 0) {
                const parsedOldCars = oldCarsStr
                    ? safeParseJson<unknown>(oldCarsStr)
                    : null;
                const parsedOldSingleCar = oldSingleCarStr
                    ? safeParseJson<unknown>(oldSingleCarStr)
                    : null;

                if (
                    Array.isArray(parsedOldCars) &&
                    parsedOldCars.length > 0 &&
                    parsedOldCars.every(
                        (item) => typeof item === "object" && item !== null,
                    )
                ) {
                    currentCars = parsedOldCars as CarConfiguration[];
                    const parsedActiveId = oldActiveIdStr
                        ? safeParseJson<unknown>(oldActiveIdStr)
                        : null;
                    currentActiveCarId =
                        typeof parsedActiveId === "string"
                            ? parsedActiveId
                            : oldActiveIdStr || currentCars[0].id;
                } else if (
                    parsedOldSingleCar &&
                    typeof parsedOldSingleCar === "object" &&
                    !Array.isArray(parsedOldSingleCar)
                ) {
                    const newId = generateId();
                    currentCars = [
                        {
                            inclusiveReturnTravel: true,
                            ...(parsedOldSingleCar as Partial<CarConfiguration>),
                            id: newId,
                            name: t("label.my-car"),
                        },
                    ];
                    currentActiveCarId = newId;
                } else {
                    const newId = generateId();
                    currentCars = [
                        {
                            id: newId,
                            name: t("label.my-car"),
                            inclusiveReturnTravel: true,
                        },
                    ];
                    currentActiveCarId = newId;
                }

                carStore.setCars(currentCars);
                carStore.setActiveCarId(currentActiveCarId);
            }

            if (oldCarsStr !== null) localStorage.removeItem(LS_CARS_KEY);
            if (oldActiveIdStr !== null)
                localStorage.removeItem(LS_ACTIVE_CAR_ID_KEY);
            if (oldSingleCarStr !== null)
                localStorage.removeItem(LS_CAR_CONFIGURATION_KEY);

            if (!currentCars.some((c) => c.id === currentActiveCarId)) {
                currentActiveCarId = currentCars[0].id;
                carStore.setActiveCarId(currentActiveCarId);
            }

            // 2. Refill Log Migration
            const oldLogStr = localStorage.getItem(LS_REFILL_LOG);
            if (oldLogStr !== null) {
                if (refillLogStore.log.length === 0) {
                    const parsedLog = safeParseJson<unknown>(oldLogStr);
                    if (Array.isArray(parsedLog)) {
                        const migratedLog = parsedLog
                            .filter(
                                (entry): entry is Partial<RefillEntry> =>
                                    typeof entry === "object" && entry !== null,
                            )
                            .map((entry) => ({
                                ...entry,
                                carId: entry.carId || currentActiveCarId,
                            })) as RefillEntry[];
                        refillLogStore.setLog(migratedLog);
                    }
                }
                localStorage.removeItem(LS_REFILL_LOG);
            }

            // 3. Remap legacy "default" car ID across cars and logs
            const latestCars = useCarStore.getState().cars;
            const latestActiveCarId = useCarStore.getState().activeCarId;
            const latestLog = useRefillLogStore.getState().log;

            const hasDefaultCar = latestCars.some((c) => c.id === "default");
            const hasDefaultActive = latestActiveCarId === "default";
            const hasDefaultLogs = latestLog.some((e) => e.carId === "default");

            if (hasDefaultCar || hasDefaultActive || hasDefaultLogs) {
                const newDefaultId = hasDefaultCar
                    ? generateId()
                    : latestCars[0]?.id ?? generateId();

                if (hasDefaultCar) {
                    carStore.setCars(
                        latestCars.map((c) =>
                            c.id === "default" ? { ...c, id: newDefaultId } : c,
                        ),
                    );
                }
                if (hasDefaultActive) {
                    carStore.setActiveCarId(newDefaultId);
                }
                if (hasDefaultLogs) {
                    refillLogStore.setLog(
                        latestLog.map((e) =>
                            e.carId === "default"
                                ? { ...e, carId: newDefaultId }
                                : e,
                        ),
                    );
                }
            }

            // 4. Station Config Migration
            const oldStationConfigStr = localStorage.getItem(
                LS_STATION_CONFIGURATION_KEY,
            );
            if (oldStationConfigStr !== null) {
                const parsed =
                    safeParseJson<Partial<StationFilter>>(oldStationConfigStr);
                if (
                    parsed &&
                    typeof parsed === "object" &&
                    !Array.isArray(parsed)
                ) {
                    // Preserve legacy appStartAction inference from old StationsContext
                    if (
                        parsed.appStartAction === undefined &&
                        parsed.lastSearchTerm !== undefined
                    ) {
                        parsed.appStartAction =
                            parsed.lastSearchTerm !== null
                                ? "lastSearchTerm"
                                : "none";
                    }
                    stationStore.setStationConfig(parsed);
                }
                localStorage.removeItem(LS_STATION_CONFIGURATION_KEY);
            }

            // 5. Tracking Migration
            localStorage.removeItem(LS_ALLOW_TRACKING_OLD);
            const oldTrackingStr = localStorage.getItem(LS_TRACKING_AGREEMENT);
            if (oldTrackingStr !== null) {
                const data = safeParseJson<{
                    version?: number;
                    agreement?: boolean;
                }>(oldTrackingStr);
                if (
                    data?.version === 1 &&
                    typeof data.agreement === "boolean"
                ) {
                    trackingStore.setAllowTracking(data.agreement);
                }
                localStorage.removeItem(LS_TRACKING_AGREEMENT);
            }

            // 6. App State Migration
            const oldVersionStr = localStorage.getItem(LS_LAST_VISITED_VERSION);
            if (oldVersionStr !== null) {
                const parsed = safeParseJson<unknown>(oldVersionStr);
                const version =
                    typeof parsed === "string" ? parsed : oldVersionStr;
                appStore.setLastVisitedVersion(version);
                localStorage.removeItem(LS_LAST_VISITED_VERSION);
            }
        } catch (error) {
            console.error("Storage migration failed", error);
        } finally {
            useAppStore.getState().setHasMigrated(true);
        }
    }, [storesHydrated, t]);

    return null;
};
