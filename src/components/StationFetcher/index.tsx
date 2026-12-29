"use client";

import { useEffect } from "react";
import { useStationStore } from "@/store/useStationStore";
import {
    selectActiveCar,
    useActiveCar,
    useCarStore,
} from "@/store/useCarStore";
import { useTranslations } from "next-intl";

export const StationFetcher = () => {
    const t = useTranslations();
    const coords = useStationStore((state) => state.coords);
    const stationConfig = useStationStore((state) => state.stationConfig);
    const fetchStations = useStationStore((state) => state.fetchStations);
    const recalculateEfficiency = useStationStore(
        (state) => state.recalculateEfficiency,
    );
    const carConfig = useActiveCar();

    useEffect(() => {
        if (!coords) return;
        const latestStationConfig = useStationStore.getState().stationConfig;
        const latestCarConfig = selectActiveCar(useCarStore.getState());
        void fetchStations(coords, latestStationConfig, latestCarConfig, t);
    }, [coords, stationConfig.type, stationConfig.radius, fetchStations, t]);

    useEffect(() => {
        if (carConfig) {
            recalculateEfficiency(carConfig);
        }
    }, [carConfig, recalculateEfficiency]);

    return null;
};
