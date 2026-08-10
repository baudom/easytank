import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CalculatedStation, Coords, StationFilter } from "@/model";
import {
    PARAM_FUEL_TYPE,
    PARAM_LATITUDE,
    PARAM_LONGITUDE,
    PARAM_RADIUS,
    PARAM_REFRESH,
    PARAM_REFRESH_VALUE_TRUE,
    Station,
    StationSuccessResponse,
} from "@/model/tankerkoenig";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconCurrentLocationOff } from "@tabler/icons-react";
import React from "react";
import { rem } from "@mantine/core";
import { sortByNumberAsc } from "@/helper/sortings";
import { NOTIFICATION_TIMEOUT } from "@/model/constants";
import { calculateDiscount } from "@/model/ryd";
import { CarConfiguration } from "@/model";

const DEFAULT_STATION_CONFIG: StationFilter = {
    radius: 10,
    type: "diesel",
    brands: [],
    onlyOpen: true,
    onlyAvailable: true,
    onlyRydSupported: false,
    order: "refillPrice",
    lastSearchTerm: null,
    appStartAction: "none",
    saveSearchHistory: true,
    searchHistory: [],
};

const iconStyle = { width: rem(18), height: rem(18) };

interface StationState {
    loading: boolean;
    coords?: Coords;
    stations?: CalculatedStation[];
    stationConfig: StationFilter;
    setLoading: (loading: boolean) => void;
    setCoords: (coords: Coords) => void;
    setStations: (stations: CalculatedStation[]) => void;
    setStationConfig: (config: Partial<StationFilter>) => void;
    recalculateEfficiency: (carConfig: CarConfiguration) => void;
    fetchStations: (
        coords: Coords,
        config: StationFilter,
        carConfig: CarConfiguration,
        t: (key: string, values?: any) => string,
    ) => Promise<void>;
}

export const useStationStore = create<StationState>()(
    persist(
        (set, get) => ({
            loading: false,
            coords: undefined,
            stations: undefined,
            stationConfig: DEFAULT_STATION_CONFIG,
            setLoading: (loading) => set({ loading }),
            setCoords: (coords) => set({ coords }),
            setStations: (stations) => set({ stations }),
            setStationConfig: (config) =>
                set((state) => ({
                    stationConfig: { ...state.stationConfig, ...config },
                })),
            recalculateEfficiency: (carConfig) => {
                const { stations, setStations } = get();
                if (!stations) return;

                const calculateStationEfficiency = (
                    station: Station,
                ): CalculatedStation => {
                    if (
                        !carConfig ||
                        carConfig.averageConsumption100Km === undefined ||
                        carConfig.refillVolume === undefined ||
                        carConfig.inclusiveReturnTravel === undefined
                    ) {
                        return { ...station, refillPrice: undefined };
                    }

                    const fuelPerKm =
                        Number(carConfig.averageConsumption100Km) / 100;
                    const fuelConsumptionDistance = fuelPerKm * station.dist;
                    const totalLiter =
                        Number(carConfig.refillVolume) +
                        fuelConsumptionDistance *
                            (carConfig.inclusiveReturnTravel ? 2 : 0);

                    const rydDiscount =
                        station.isRydSupportedBrand && carConfig.rydFuelDiscount
                            ? calculateDiscount(
                                  carConfig.refillVolume,
                                  carConfig.rydFuelDiscount,
                              )
                            : 0;

                    return {
                        ...station,
                        refillPrice:
                            station.price !== undefined
                                ? Number(
                                      (
                                          totalLiter * station.price -
                                          rydDiscount
                                      ).toFixed(2),
                                  )
                                : undefined,
                    };
                };

                setStations(
                    stations
                        .map(calculateStationEfficiency)
                        .sort((a, b) =>
                            a.refillPrice && b.refillPrice
                                ? sortByNumberAsc(a.refillPrice, b.refillPrice)
                                : 0,
                        ),
                );
            },
            fetchStations: async (coords, config, carConfig, t) => {
                const { setLoading, setStations } = get();

                const calculateStationEfficiency = (
                    station: Station,
                ): CalculatedStation => {
                    if (
                        !carConfig ||
                        carConfig.averageConsumption100Km === undefined ||
                        carConfig.refillVolume === undefined ||
                        carConfig.inclusiveReturnTravel === undefined
                    ) {
                        return { ...station, refillPrice: undefined };
                    }

                    const fuelPerKm =
                        Number(carConfig.averageConsumption100Km) / 100;
                    const fuelConsumptionDistance = fuelPerKm * station.dist;
                    const totalLiter =
                        Number(carConfig.refillVolume) +
                        fuelConsumptionDistance *
                            (carConfig.inclusiveReturnTravel ? 2 : 0);

                    const rydDiscount =
                        station.isRydSupportedBrand && carConfig.rydFuelDiscount
                            ? calculateDiscount(
                                  carConfig.refillVolume,
                                  carConfig.rydFuelDiscount,
                              )
                            : 0;

                    return {
                        ...station,
                        refillPrice:
                            station.price !== undefined
                                ? Number(
                                      (
                                          totalLiter * station.price -
                                          rydDiscount
                                      ).toFixed(2),
                                  )
                                : undefined,
                    };
                };

                const params = new URLSearchParams();
                params.append(PARAM_LATITUDE, `${coords.latitude}`);
                params.append(PARAM_LONGITUDE, `${coords.longitude}`);
                params.append(PARAM_RADIUS, `${config.radius}`);
                params.append(PARAM_FUEL_TYPE, config.type);

                const performFetch = async (isRefresh = false) => {
                    const fetchParams = new URLSearchParams(params);
                    if (isRefresh) {
                        fetchParams.append(
                            PARAM_REFRESH,
                            PARAM_REFRESH_VALUE_TRUE,
                        );
                    }

                    const response = await fetch(
                        `/api/stations?${fetchParams.toString()}`,
                    );
                    if (!response.ok) {
                        const res = await response.json();
                        throw new Error(JSON.stringify(res));
                    }

                    const res: StationSuccessResponse = await response.json();
                    setStations(
                        res && res.stations.length
                            ? res.stations
                                  .map(calculateStationEfficiency)
                                  .sort((a, b) =>
                                      a.refillPrice && b.refillPrice
                                          ? sortByNumberAsc(
                                                a.refillPrice,
                                                b.refillPrice,
                                            )
                                          : 0,
                                  )
                            : [],
                    );
                    return res;
                };

                setLoading(true);
                const notificationId = notifications.show({
                    loading: true,
                    title: t("notification.station-search-in-progress"),
                    message: undefined,
                    autoClose: false,
                    withCloseButton: false,
                });

                try {
                    await performFetch().catch(console.error);
                    const res = await performFetch(true);

                    notifications.update({
                        id: notificationId,
                        color: "green",
                        title: t("notification.search-successful"),
                        message: t("text.n-stations-found", {
                            count: res.stations.length,
                        }),
                        icon: React.createElement(IconCheck, {
                            style: iconStyle,
                        }),
                        loading: false,
                        autoClose: NOTIFICATION_TIMEOUT,
                        withCloseButton: true,
                    });
                } catch (e) {
                    console.error(e);
                    notifications.update({
                        id: notificationId,
                        color: "red",
                        title: t("notification.search-failed"),
                        message: t("text.please-retry"),
                        icon: React.createElement(IconCurrentLocationOff, {
                            style: iconStyle,
                        }),
                        loading: false,
                        autoClose: NOTIFICATION_TIMEOUT,
                        withCloseButton: true,
                    });
                } finally {
                    setLoading(false);
                }
            },
        }),
        {
            name: "zustand_station_config",
            partialize: (state) => ({ stationConfig: state.stationConfig }),
        },
    ),
);
