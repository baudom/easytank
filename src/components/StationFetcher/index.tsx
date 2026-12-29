"use client";

import { useEffect } from "react";
import { useStationStore } from "@/store/useStationStore";
import { useActiveCar } from "@/store/useCarStore";
import { useTranslations } from "next-intl";

/**
 * Headless component that handles data fetching and efficiency recalculation
 * reacting to state changes in StationStore and CarStore.
 */
export const StationFetcher = () => {
    const t = useTranslations();
    const coords = useStationStore((state) => state.coords);
    const stationConfig = useStationStore((state) => state.stationConfig);
    const fetchStations = useStationStore((state) => state.fetchStations);
    const recalculateEfficiency = useStationStore(
        (state) => state.recalculateEfficiency,
    );
    const carConfig = useActiveCar();

    // Re-fetch stations when coordinates or config change
    useEffect(() => {
        if (coords && carConfig) {
            void fetchStations(coords, stationConfig, carConfig, t);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        coords,
        stationConfig.type,
        stationConfig.radius,
        carConfig,
        fetchStations,
    ]);

    // Recalculate efficiency when car configuration changes
    useEffect(() => {
        if (carConfig) {
            recalculateEfficiency(carConfig);
        }
    }, [carConfig, recalculateEfficiency]);

    return null;
};
