"use client";

import {
    ActionIcon,
    Affix,
    Box,
    Container,
    Group,
    rem,
    Select,
    Stack,
    Text,
    Title,
    Tooltip,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconArrowLeft, IconPlus } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { RefillEntry } from "@/model";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import React, { FC, useCallback, useEffect, useMemo, useState } from "react";
import {
    calculateConsumption,
    calculateCostPer100km,
    calculateTrend,
    isValidImportData,
} from "@/helper/refill";
import {
    DeleteConfirmationModal,
    ImportConfirmationModal,
    ManagementMenu,
    RefillCard,
    RefillEntryModal,
    RefillSkeleton,
    RefillTimelineStats,
    ResetConfirmationModal,
} from "@/components/RefillLog";
import { useCarStore, DEFAULT_CAR } from "@/store/useCarStore";
import { useRefillLogStore } from "@/store/useRefillLogStore";
import { useShallow } from "zustand/react/shallow";
import CarConfigurationButton from "@/components/CarConfiguration/Button";

const RefillLogPage: FC = () => {
    const t = useTranslations();
    const router = useRouter();
    const { activeCarId, setActiveCarId, cars } = useCarStore(
        useShallow((state) => ({
            activeCarId: state.activeCarId,
            setActiveCarId: state.setActiveCarId,
            cars: state.cars,
        })),
    );
    const { log, deleteEntry, setLog } = useRefillLogStore(
        useShallow((state) => ({
            log: state.log,
            deleteEntry: state.deleteEntry,
            setLog: state.setLog,
        })),
    );

    const carConfig = useMemo(
        () =>
            cars.find((c) => c.id === activeCarId) || {
                ...DEFAULT_CAR,
                name: t("label.my-car"),
            },
        [cars, activeCarId, t],
    );

    const carOptions = useMemo(() => {
        const options = cars.map((c) => ({ value: c.id, label: c.name }));
        if (
            options.length === 0 ||
            (activeCarId === DEFAULT_CAR.id &&
                !options.some((o) => o.value === DEFAULT_CAR.id))
        ) {
            options.push({ value: DEFAULT_CAR.id, label: t("label.my-car") });
        }
        return options;
    }, [cars, activeCarId, t]);

    const [isEntryModalOpened, setIsEntryModalOpened] = useState(false);
    const [entryToEdit, setEntryToEdit] = useState<RefillEntry | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [hydrated, setHydrated] = useState(false);
    const [resetModalOpened, setResetModalOpened] = useState(false);
    const [importModalOpened, setImportModalOpened] = useState(false);
    const [pendingImportData, setPendingImportData] = useState<
        RefillEntry[] | null
    >(null);

    useEffect(() => {
        const handle = requestAnimationFrame(() => setHydrated(true));
        return () => cancelAnimationFrame(handle);
    }, []);

    const activeCarLog = useMemo(() => {
        return log.filter((e) => e.carId === activeCarId);
    }, [log, activeCarId]);

    const sortedLog = useMemo(() => {
        return [...activeCarLog].sort((a, b) => b.mileage - a.mileage);
    }, [activeCarLog]);

    const lastMileage = useMemo(() => {
        return sortedLog.length > 0 ? sortedLog[0].mileage : 0;
    }, [sortedLog]);

    const handleEditEntry = useCallback((entry: RefillEntry) => {
        setEntryToEdit(entry);
        setIsEntryModalOpened(true);
    }, []);

    const handleDeleteEntry = useCallback(() => {
        if (!deleteId) return;
        deleteEntry(deleteId);
        setDeleteId(null);
    }, [deleteId, deleteEntry]);

    const handleExport = useCallback(() => {
        const data = {
            type: "easytank-refill-log",
            version: 1,
            exportedAt: new Date().toISOString(),
            log: activeCarLog,
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `easytank-log-${carConfig.name}-${dayjs().format(
            "YYYY-MM-DD",
        )}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        notifications.show({
            title: t("action.export"),
            message: t("label.export-success"),
            color: "blue",
        });
    }, [activeCarLog, carConfig.name, t]);

    const handleImportFile = useCallback(
        (file: File) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const content = e.target?.result as string;
                    const data = JSON.parse(content);

                    if (isValidImportData(data)) {
                        const taggedLog = data.log.map((entry) => ({
                            ...entry,
                            carId: activeCarId,
                        }));
                        setPendingImportData(taggedLog);
                        setImportModalOpened(true);
                    } else {
                        throw new Error("Invalid format");
                    }
                } catch (_error) {
                    notifications.show({
                        title: t("action.import"),
                        message: t("label.import-failed"),
                        color: "red",
                    });
                }
            };
            reader.readAsText(file);
        },
        [t, activeCarId],
    );

    const confirmImport = useCallback(() => {
        if (pendingImportData) {
            setLog([
                ...log.filter((e) => e.carId !== activeCarId),
                ...pendingImportData,
            ]);
            setPendingImportData(null);
            setImportModalOpened(false);
            notifications.show({
                title: t("action.import"),
                message: t("label.import-success"),
                color: "green",
            });
        }
    }, [pendingImportData, setLog, log, t, activeCarId]);

    const handleResetLog = useCallback(() => {
        setLog(log.filter((e) => e.carId !== activeCarId));
        setResetModalOpened(false);
        notifications.show({
            title: t("action.reset"),
            message: t("label.reset-success"),
            color: "blue",
        });
    }, [setLog, log, t, activeCarId]);

    const items = sortedLog.map((entry, index) => {
        const nextEntry = sortedLog[index + 1];
        const prevEntry = sortedLog[index + 2];

        let consumption = 0;
        let costPer100km = 0;
        let distance = 0;

        if (nextEntry) {
            distance = entry.mileage - nextEntry.mileage;
            consumption = calculateConsumption(entry.volume, distance);
            costPer100km = calculateCostPer100km(consumption, nextEntry.price);
        }

        let trendPercent: number | null = null;
        if (nextEntry && prevEntry) {
            const prevDistance = nextEntry.mileage - prevEntry.mileage;
            const prevConsumption = calculateConsumption(
                nextEntry.volume,
                prevDistance,
            );
            trendPercent = calculateTrend(consumption, prevConsumption);
        }

        return (
            <React.Fragment key={entry.id}>
                <RefillCard
                    entry={entry}
                    onEdit={handleEditEntry}
                    onDelete={setDeleteId}
                />

                {nextEntry && (
                    <RefillTimelineStats
                        consumption={consumption}
                        costPer100km={costPer100km}
                        distance={distance}
                        trendPercent={trendPercent}
                        volume={entry.volume}
                        prevPrice={nextEntry.price}
                    />
                )}
            </React.Fragment>
        );
    });

    return (
        <Container
            size="lg"
            pt="xl"
            style={{ flex: 1, width: "100%" }}
        >
            <Stack gap="xl">
                <Group
                    justify="space-between"
                    align="flex-end"
                >
                    <Group align="flex-start">
                        <ActionIcon
                            variant="subtle"
                            size="xl"
                            onClick={() => router.back()}
                        >
                            <IconArrowLeft
                                style={{ width: rem(18), height: rem(18) }}
                                stroke={1.5}
                            />
                        </ActionIcon>
                        <Stack gap={0}>
                            <Title order={2}>{t("label.refill-log")}</Title>
                            <Group
                                gap="xs"
                                mt={4}
                            >
                                <Select
                                    data={carOptions}
                                    value={activeCarId}
                                    onChange={(val) =>
                                        val && setActiveCarId(val)
                                    }
                                    size="lg"
                                    allowDeselect={false}
                                />
                                <CarConfigurationButton size="xl" />
                                <ManagementMenu
                                    onExport={handleExport}
                                    onImport={handleImportFile}
                                    onReset={() => setResetModalOpened(true)}
                                />
                            </Group>
                        </Stack>
                    </Group>
                    <Group gap="xs">
                        <Tooltip label={t("label.add-entry")}>
                            <ActionIcon
                                visibleFrom="md"
                                variant="gradient"
                                size="xl"
                                onClick={() => {
                                    setEntryToEdit(null);
                                    setIsEntryModalOpened(true);
                                }}
                            >
                                <IconPlus size={18} />
                            </ActionIcon>
                        </Tooltip>
                    </Group>
                </Group>

                {!hydrated ? (
                    <RefillSkeleton />
                ) : (
                    <Stack gap={0}>
                        {activeCarLog.length === 0 ? (
                            <Text
                                ta="center"
                                c="dimmed"
                                py="xl"
                            >
                                {t("label.no-entries")}
                            </Text>
                        ) : (
                            items
                        )}
                    </Stack>
                )}
            </Stack>

            <RefillEntryModal
                opened={isEntryModalOpened}
                onClose={() => {
                    setIsEntryModalOpened(false);
                    setEntryToEdit(null);
                }}
                entryToEdit={entryToEdit}
                activeCarId={activeCarId}
                carOptions={carOptions}
                lastMileage={lastMileage}
            />

            <DeleteConfirmationModal
                opened={!!deleteId}
                onClose={() => setDeleteId(null)}
                onConfirm={handleDeleteEntry}
            />

            <ResetConfirmationModal
                opened={resetModalOpened}
                onClose={() => setResetModalOpened(false)}
                onConfirm={handleResetLog}
            />

            <ImportConfirmationModal
                opened={importModalOpened}
                onClose={() => {
                    setImportModalOpened(false);
                    setPendingImportData(null);
                }}
                onConfirm={confirmImport}
            />

            <Affix
                position={{ bottom: 20, right: 20 }}
                style={{ pointerEvents: "none" }}
            >
                <Box hiddenFrom="md">
                    <ActionIcon
                        size={rem(64)}
                        radius="xl"
                        variant="gradient"
                        onClick={() => {
                            setEntryToEdit(null);
                            setIsEntryModalOpened(true);
                        }}
                        style={{ pointerEvents: "auto" }}
                    >
                        <IconPlus style={{ width: rem(24), height: rem(24) }} />
                    </ActionIcon>
                </Box>
            </Affix>
        </Container>
    );
};

export default RefillLogPage;
