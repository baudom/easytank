"use client";

import { useEffect, useRef, useState } from "react";
import { useCarStore } from "@/store/useCarStore";
import { useStationStore } from "@/store/useStationStore";
import { useRefillLogStore } from "@/store/useRefillLogStore";
import { useTrackingStore } from "@/store/useTrackingStore";
import { useAppStore } from "@/store/useAppStore";
import { generateId } from "@/helper/id";
import {
    LS_ALLOW_TRACKING_OLD,
    LS_CAR_CONFIGURATION_KEY,
    LS_LAST_VISITED_VERSION,
    LS_STATION_CONFIGURATION_KEY,
    LS_TRACKING_AGREEMENT,
} from "@/model/constants";
import { CarConfiguration, StationFilter } from "@/model";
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
            const stationStore = useStationStore.getState();
            const trackingStore = useTrackingStore.getState();
            const appStore = useAppStore.getState();

            // 1. Legacy single-car migration from main
            const oldSingleCarStr = localStorage.getItem(
                LS_CAR_CONFIGURATION_KEY,
            );
            let currentCars = carStore.cars;
            let currentActiveCarId = carStore.activeCarId;

            if (currentCars.length === 0) {
                const parsedOldCar = oldSingleCarStr
                    ? safeParseJson<unknown>(oldSingleCarStr)
                    : null;
                const newId = generateId();

                if (
                    parsedOldCar &&
                    typeof parsedOldCar === "object" &&
                    !Array.isArray(parsedOldCar)
                ) {
                    currentCars = [
                        {
                            inclusiveReturnTravel: true,
                            ...(parsedOldCar as Partial<CarConfiguration>),
                            id: newId,
                            name: t("label.my-car"),
                        },
                    ];
                } else {
                    currentCars = [
                        {
                            id: newId,
                            name: t("label.my-car"),
                            inclusiveReturnTravel: true,
                        },
                    ];
                }
                currentActiveCarId = newId;
                carStore.setCars(currentCars);
                carStore.setActiveCarId(currentActiveCarId);
            }

            if (oldSingleCarStr !== null) {
                localStorage.removeItem(LS_CAR_CONFIGURATION_KEY);
            }

            if (!currentCars.some((c) => c.id === currentActiveCarId)) {
                carStore.setActiveCarId(currentCars[0].id);
            }

            // 2. Station Config Migration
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

            // 3. Tracking Migration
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

            // 4. App State Migration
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
