"use client";

import { Button, Card, Group, SimpleGrid, Text } from "@mantine/core";
import { IconCheck } from "@tabler/icons-react";
import { useFormatter, useTranslations } from "next-intl";
import { FC } from "react";
import { OverallRefillStats } from "@/helper/refill";

export type RefillSummaryCardProps = {
    stats: OverallRefillStats;
    carName: string;
    currentCarConsumption?: number;
    onApplyConsumption: (consumption: number) => void;
};

export const RefillSummaryCard: FC<RefillSummaryCardProps> = ({
    stats,
    currentCarConsumption,
    onApplyConsumption,
}) => {
    const t = useTranslations();
    const format = useFormatter();

    const roundedConsumption = Number(stats.averageConsumption.toFixed(2));
    const canApply =
        Math.abs((currentCarConsumption ?? 0) - roundedConsumption) >= 0.01;

    return (
        <Card
            withBorder
            radius="md"
            p="md"
            shadow="sm"
        >
            <Group
                justify="space-between"
                align="center"
                mb="xs"
            >
                <Text
                    size="xs"
                    c="dimmed"
                    fw={700}
                    tt="uppercase"
                >
                    {t("label.overview")}
                </Text>
                {canApply && (
                    <Button
                        variant="light"
                        size="compact-xs"
                        leftSection={<IconCheck size={14} />}
                        onClick={() => onApplyConsumption(roundedConsumption)}
                    >
                        {t("action.apply-consumption")}
                    </Button>
                )}
            </Group>

            <SimpleGrid cols={{ base: 2, sm: 4 }}>
                <div>
                    <Text
                        size="xs"
                        c="dimmed"
                    >
                        ∅ {t("label.consumption")}
                    </Text>
                    <Text
                        fw={700}
                        c="blue"
                    >
                        {format.number(stats.averageConsumption, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}{" "}
                        l/100km
                    </Text>
                </div>
                <div>
                    <Text
                        size="xs"
                        c="dimmed"
                    >
                        {t("label.cost-per-100km")}
                    </Text>
                    <Text
                        fw={700}
                        c="green"
                    >
                        {format.number(stats.averageCostPer100km, {
                            style: "currency",
                            currency: "EUR",
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                    </Text>
                </div>
                <div>
                    <Text
                        size="xs"
                        c="dimmed"
                    >
                        {t("label.total-distance")}
                    </Text>
                    <Text fw={600}>
                        {format.number(stats.totalDistance)} km
                    </Text>
                </div>
                <div>
                    <Text
                        size="xs"
                        c="dimmed"
                    >
                        {t("label.total-spent")}
                    </Text>
                    <Text fw={600}>
                        {format.number(stats.totalSpent, {
                            style: "currency",
                            currency: "EUR",
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                    </Text>
                </div>
            </SimpleGrid>
        </Card>
    );
};
