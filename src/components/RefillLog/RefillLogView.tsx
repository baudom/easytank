"use client";

import {
    ActionIcon,
    Affix,
    Alert,
    Box,
    Button,
    Group,
    rem,
    Select,
    Skeleton,
    Stack,
    Text,
    Title,
    Tooltip,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconArrowLeft, IconInfoCircle, IconPlus } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import dayjs from "dayjs";
import React, { FC, useCallback, useMemo, useState } from "react";
import { LocaleType, RefillEntry } from "@/model";
import {
    buildExportData,
    calculateConsumption,
    calculateCostPer100km,
    calculateOverallStats,
    calculateTrend,
    ParsedImportData,
    parseImportData,
} from "@/helper/refill";
import { useAppStore } from "@/store/useAppStore";
import { DEFAULT_CAR, useCarStore } from "@/store/useCarStore";
import { useRefillLogStore } from "@/store/useRefillLogStore";
import { useShallow } from "zustand/react/shallow";
import CarConfigurationButton from "@/components/CarConfiguration/Button";
import { DeleteConfirmationModal } from "./DeleteConfirmationModal";
import {
    ImportConfirmationModal,
    ImportSummary,
} from "./ImportConfirmationModal";
import { ManagementMenu } from "./ManagementMenu";
import { RefillCard } from "./RefillCard";
import { RefillEntryModal } from "./RefillEntryModal";
import { RefillSkeleton } from "./RefillSkeleton";
import { RefillSummaryCard } from "./RefillSummaryCard";
import { RefillTimelineStats } from "./RefillTimelineStats";
import { ResetConfirmationModal } from "./ResetConfirmationModal";

type RefillLogViewProps = {
    locale: LocaleType;
};

export const RefillLogView: FC<RefillLogViewProps> = ({ locale }) => {
    const t = useTranslations();
    const hasMigrated = useAppStore((state) => state.hasMigrated);
    const { cars, activeCarId, setCars, setActiveCarId, updateCar } =
        useCarStore(
            useShallow((state) => ({
                cars: state.cars,
                activeCarId: state.activeCarId,
                setCars: state.setCars,
                setActiveCarId: state.setActiveCarId,
                updateCar: state.updateCar,
            })),
        );
    const {
        log,
        setLog,
        deleteEntry,
        deleteEntriesByCarId,
        replaceCarEntries,
    } = useRefillLogStore(
        useShallow((state) => ({
            log: state.log,
            setLog: state.setLog,
            deleteEntry: state.deleteEntry,
            deleteEntriesByCarId: state.deleteEntriesByCarId,
            replaceCarEntries: state.replaceCarEntries,
        })),
    );

    const carConfig = useMemo(() => {
        const matched = cars.find((c) => c.id === activeCarId);
        if (matched) return matched;
        if (cars.length > 0) return cars[0];
        return {
            ...DEFAULT_CAR,
            name: t("label.my-car"),
        };
    }, [cars, activeCarId, t]);

    const carOptions = useMemo(() => {
        if (cars.length === 0) {
            return [{ value: DEFAULT_CAR.id, label: t("label.my-car") }];
        }
        return cars.map((c) => ({
            value: c.id,
            label: c.name || t("label.my-car"),
        }));
    }, [cars, t]);

    const [isEntryModalOpened, setIsEntryModalOpened] = useState(false);
    const [entryToEdit, setEntryToEdit] = useState<RefillEntry | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [resetModalOpened, setResetModalOpened] = useState(false);
    const [importModalOpened, setImportModalOpened] = useState(false);
    const [pendingImportData, setPendingImportData] =
        useState<ParsedImportData | null>(null);

    const activeCarLog = useMemo(
        () => log.filter((entry) => entry.carId === carConfig.id),
        [log, carConfig.id],
    );

    const sortedLog = useMemo(
        () =>
            [...activeCarLog].sort((a, b) => {
                if (b.mileage !== a.mileage) return b.mileage - a.mileage;
                return b.date.localeCompare(a.date);
            }),
        [activeCarLog],
    );

    const overallStats = useMemo(
        () => calculateOverallStats(sortedLog),
        [sortedLog],
    );

    const handleOpenAdd = useCallback(() => {
        setEntryToEdit(null);
        setIsEntryModalOpened(true);
    }, []);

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
        const data = buildExportData(cars, carConfig.id, log);
        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `easytank-backup-${dayjs().format("YYYY-MM-DD")}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        notifications.show({
            title: t("action.export"),
            message: t("label.export-success"),
            color: "blue",
        });
    }, [cars, carConfig.id, log, t]);

    const handleImportFile = useCallback(
        (file: File) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const content = e.target?.result;
                    if (typeof content !== "string") {
                        throw new Error("Invalid file content");
                    }
                    const raw = JSON.parse(content) as unknown;
                    const parsed = parseImportData(raw, carConfig.id);
                    if (!parsed) {
                        throw new Error("Invalid format");
                    }
                    setPendingImportData(parsed);
                    setImportModalOpened(true);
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
        [carConfig.id, t],
    );

    const confirmImport = useCallback(() => {
        if (!pendingImportData) return;

        if (pendingImportData.version === 2) {
            setCars(pendingImportData.cars);
            setActiveCarId(pendingImportData.activeCarId);
            setLog(pendingImportData.log);
        } else {
            replaceCarEntries(carConfig.id, pendingImportData.log);
        }

        setPendingImportData(null);
        setImportModalOpened(false);
        notifications.show({
            title: t("action.import"),
            message: t("label.import-success"),
            color: "green",
        });
    }, [
        carConfig.id,
        pendingImportData,
        replaceCarEntries,
        setActiveCarId,
        setCars,
        setLog,
        t,
    ]);

    const handleResetLog = useCallback(() => {
        deleteEntriesByCarId(carConfig.id);
        setResetModalOpened(false);
        notifications.show({
            title: t("action.reset"),
            message: t("label.reset-success"),
            color: "blue",
        });
    }, [carConfig.id, deleteEntriesByCarId, t]);

    const handleApplyConsumption = useCallback(
        (consumption: number) => {
            updateCar({
                ...carConfig,
                averageConsumption100Km: consumption,
            });
            notifications.show({
                title: t("label.configure-car"),
                message: t("label.consumption-applied", {
                    carName: carConfig.name || t("label.my-car"),
                }),
                color: "green",
            });
        },
        [carConfig, t, updateCar],
    );

    const importSummary = useMemo<ImportSummary | null>(() => {
        if (!pendingImportData) return null;
        return {
            version: pendingImportData.version,
            carCount:
                pendingImportData.version === 2
                    ? pendingImportData.cars.length
                    : 1,
            entryCount: pendingImportData.log.length,
            activeCarName: carConfig.name || t("label.my-car"),
        };
    }, [carConfig.name, pendingImportData, t]);

    const items = sortedLog.map((entry, index) => {
        const nextEntry = sortedLog[index + 1];
        const prevEntry = sortedLog[index + 2];

        let consumption = 0;
        let costPer100km = 0;
        let distance = 0;

        if (nextEntry) {
            distance = entry.mileage - nextEntry.mileage;
            if (distance > 0) {
                consumption = calculateConsumption(entry.volume, distance);
                costPer100km = calculateCostPer100km(
                    consumption,
                    nextEntry.price,
                );
            }
        }

        let trendPercent: number | null = null;
        if (nextEntry && prevEntry && distance > 0) {
            const prevDistance = nextEntry.mileage - prevEntry.mileage;
            if (prevDistance > 0) {
                const prevConsumption = calculateConsumption(
                    nextEntry.volume,
                    prevDistance,
                );
                trendPercent = calculateTrend(consumption, prevConsumption);
            }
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

    const carName = carConfig.name || t("label.my-car");

    return (
        <>
            <Stack gap="lg">
                <Group
                    justify="space-between"
                    align="center"
                >
                    <Group gap="xs">
                        <Tooltip label={t("action.back")}>
                            <ActionIcon
                                component={Link}
                                href={`/${locale}`}
                                variant="subtle"
                                size="xl"
                                aria-label={t("action.back")}
                            >
                                <IconArrowLeft
                                    style={{
                                        width: rem(18),
                                        height: rem(18),
                                    }}
                                    stroke={1.5}
                                />
                            </ActionIcon>
                        </Tooltip>
                        <Title order={2}>{t("label.refill-log")}</Title>
                    </Group>
                    <Tooltip label={t("label.add-entry")}>
                        <ActionIcon
                            visibleFrom="md"
                            variant="gradient"
                            size="xl"
                            onClick={handleOpenAdd}
                            aria-label={t("label.add-entry")}
                        >
                            <IconPlus size={18} />
                        </ActionIcon>
                    </Tooltip>
                </Group>

                {!hasMigrated ? (
                    <>
                        <Group
                            gap="xs"
                            wrap="nowrap"
                        >
                            <Skeleton
                                h={rem(50)}
                                style={{ flex: 1 }}
                                radius="md"
                            />
                            <Skeleton
                                h={rem(44)}
                                w={rem(44)}
                                radius="md"
                            />
                            <Skeleton
                                h={rem(44)}
                                w={rem(44)}
                                radius="md"
                            />
                        </Group>
                        <RefillSkeleton />
                    </>
                ) : (
                    <>
                        <Group
                            gap="xs"
                            wrap="nowrap"
                        >
                            <Select
                                style={{ flex: 1 }}
                                data={carOptions}
                                value={carConfig.id}
                                onChange={(val) => val && setActiveCarId(val)}
                                size="lg"
                                allowDeselect={false}
                                aria-label={t("label.select-car")}
                            />
                            <CarConfigurationButton size="xl" />
                            <ManagementMenu
                                onExport={handleExport}
                                onImport={handleImportFile}
                                onReset={() => setResetModalOpened(true)}
                                canExport={cars.length > 0}
                                canReset={activeCarLog.length > 0}
                            />
                        </Group>

                        {activeCarLog.length === 0 ? (
                            <Stack
                                align="center"
                                gap="md"
                                py="xl"
                            >
                                <Text
                                    ta="center"
                                    c="dimmed"
                                >
                                    {t("label.no-entries")}
                                </Text>
                                <Button
                                    variant="gradient"
                                    leftSection={<IconPlus size={16} />}
                                    onClick={handleOpenAdd}
                                >
                                    {t("label.add-first-entry")}
                                </Button>
                            </Stack>
                        ) : (
                            <>
                                {overallStats && (
                                    <RefillSummaryCard
                                        stats={overallStats}
                                        carName={carName}
                                        currentCarConsumption={
                                            carConfig.averageConsumption100Km
                                        }
                                        onApplyConsumption={
                                            handleApplyConsumption
                                        }
                                    />
                                )}
                                <Stack gap={0}>{items}</Stack>
                                {sortedLog.length === 1 && (
                                    <Alert
                                        variant="light"
                                        color="blue"
                                        icon={<IconInfoCircle size={18} />}
                                    >
                                        {t("text.add-second-entry-hint")}
                                    </Alert>
                                )}
                            </>
                        )}
                    </>
                )}
            </Stack>

            <RefillEntryModal
                opened={isEntryModalOpened}
                onClose={() => {
                    setIsEntryModalOpened(false);
                    setEntryToEdit(null);
                }}
                entryToEdit={entryToEdit}
                activeCarId={carConfig.id}
                carOptions={carOptions}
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
                carName={carName}
                entryCount={activeCarLog.length}
            />

            <ImportConfirmationModal
                opened={importModalOpened}
                onClose={() => {
                    setImportModalOpened(false);
                    setPendingImportData(null);
                }}
                onConfirm={confirmImport}
                summary={importSummary}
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
                        onClick={handleOpenAdd}
                        aria-label={t("label.add-entry")}
                        style={{ pointerEvents: "auto" }}
                    >
                        <IconPlus style={{ width: rem(24), height: rem(24) }} />
                    </ActionIcon>
                </Box>
            </Affix>
        </>
    );
};
