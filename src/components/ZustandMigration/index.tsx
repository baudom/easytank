"use client";

import { useEffect, useState } from "react";
import { useCarStore } from "@/store/useCarStore";
import { useStationStore } from "@/store/useStationStore";
import { useRefillLogStore } from "@/store/useRefillLogStore";
import { useTrackingStore } from "@/store/useTrackingStore";
import { useAppStore } from "@/store/useAppStore";
import { generateId } from "@/helper/id";
import {
    LS_ACTIVE_CAR_ID_KEY,
    LS_CAR_CONFIGURATION_KEY,
    LS_CARS_KEY,
    LS_LAST_VISITED_VERSION,
    LS_REFILL_LOG,
    LS_STATION_CONFIGURATION_KEY,
    LS_TRACKING_AGREEMENT,
} from "@/model/constants";
import { useTranslations } from "next-intl";

export const ZustandMigration = () => {
    const t = useTranslations();
    const [storesHydrated, setStoresHydrated] = useState(false);

    useEffect(() => {
        const checkHydration = () => {
            if (
                useCarStore.persist.hasHydrated() &&
                useRefillLogStore.persist.hasHydrated()
            ) {
                setStoresHydrated(true);
            }
        };

        const unsubCar = useCarStore.persist.onFinishHydration(checkHydration);
        const unsubLog =
            useRefillLogStore.persist.onFinishHydration(checkHydration);

        checkHydration();

        return () => {
            unsubCar();
            unsubLog();
        };
    }, []);

    const cars = useCarStore((state) => state.cars);
    const activeCarId = useCarStore((state) => state.activeCarId);
    const setCars = useCarStore((state) => state.setCars);
    const setActiveCarId = useCarStore((state) => state.setActiveCarId);
    const stationConfig = useStationStore((state) => state.stationConfig);
    const setStationConfig = useStationStore((state) => state.setStationConfig);
    const log = useRefillLogStore((state) => state.log);
    const setLog = useRefillLogStore((state) => state.setLog);
    const setAllowTracking = useTrackingStore(
        (state) => state.setAllowTracking,
    );
    const setLastVisitedVersion = useAppStore(
        (state) => state.setLastVisitedVersion,
    );

    useEffect(() => {
        if (!storesHydrated) return;

        // 1. Cars Migration
        const oldCarsStr = localStorage.getItem(LS_CARS_KEY);
        const oldSingleCarStr = localStorage.getItem(LS_CAR_CONFIGURATION_KEY);

        if (cars.length === 0) {
            if (oldCarsStr) {
                setCars(JSON.parse(oldCarsStr));
                const oldActiveId = localStorage.getItem(LS_ACTIVE_CAR_ID_KEY);
                if (oldActiveId) setActiveCarId(JSON.parse(oldActiveId));
                localStorage.removeItem(LS_CARS_KEY);
                localStorage.removeItem(LS_ACTIVE_CAR_ID_KEY);
            } else if (oldSingleCarStr) {
                const oldData = JSON.parse(oldSingleCarStr);
                const newId = generateId();
                const migratedCar = {
                    ...oldData,
                    id: newId,
                    name: t("label.my-car"),
                };
                setCars([migratedCar]);
                setActiveCarId(newId);
                localStorage.removeItem(LS_CAR_CONFIGURATION_KEY);
            } else {
                const newId = generateId();
                setCars([
                    {
                        id: newId,
                        name: t("label.my-car"),
                        inclusiveReturnTravel: true,
                    },
                ]);
                setActiveCarId(newId);
            }
        }

        // 1b. Migrate "default" ID to generateId() for existing users who already have Zustand store populated
        const hasDefaultCar = cars.some((c) => c.id === "default");
        const hasDefaultActive = activeCarId === "default";

        if (hasDefaultCar || hasDefaultActive) {
            const newDefaultId = generateId();

            const newCars = hasDefaultCar
                ? cars.map((c) =>
                      c.id === "default" ? { ...c, id: newDefaultId } : c,
                  )
                : cars;

            const newActiveCarId = hasDefaultActive
                ? newDefaultId
                : activeCarId;

            setCars(newCars);
            setActiveCarId(newActiveCarId);

            const hasDefaultLogs = log.some((e) => e.carId === "default");
            if (hasDefaultLogs) {
                const newLog = log.map((e) =>
                    e.carId === "default" ? { ...e, carId: newDefaultId } : e,
                );
                setLog(newLog);
            }
        }

        // 2. Station Config Migration
        const oldStationConfigStr = localStorage.getItem(
            LS_STATION_CONFIGURATION_KEY,
        );
        if (oldStationConfigStr && Object.keys(stationConfig).length <= 1) {
            setStationConfig(JSON.parse(oldStationConfigStr));
            localStorage.removeItem(LS_STATION_CONFIGURATION_KEY);
        }

        // 3. Refill Log Migration
        const oldLogStr = localStorage.getItem(LS_REFILL_LOG);
        if (oldLogStr && log.length === 0) {
            setLog(JSON.parse(oldLogStr));
            localStorage.removeItem(LS_REFILL_LOG);
        }

        // 4. Tracking Migration
        const oldTrackingStr = localStorage.getItem(LS_TRACKING_AGREEMENT);
        if (oldTrackingStr) {
            const data = JSON.parse(oldTrackingStr);
            if (data && typeof data.agreement === "boolean") {
                setAllowTracking(data.agreement);
            }
            localStorage.removeItem(LS_TRACKING_AGREEMENT);
        }

        // 5. App State Migration
        const oldVersionStr = localStorage.getItem(LS_LAST_VISITED_VERSION);
        if (oldVersionStr) {
            setLastVisitedVersion(JSON.parse(oldVersionStr));
            localStorage.removeItem(LS_LAST_VISITED_VERSION);
        }
    }, [
        storesHydrated,
        cars,
        activeCarId,
        log,
        stationConfig,
        setCars,
        setActiveCarId,
        setStationConfig,
        setLog,
        setAllowTracking,
        setLastVisitedVersion,
        t,
    ]);

    return null;
};
