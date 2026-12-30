"use client";

import {
    Badge,
    Box,
    Code,
    Flex,
    Group,
    Stack,
    Text,
    Tooltip,
} from "@mantine/core";
import {
    IconMinus,
    IconRoute,
    IconTrendingDown,
    IconTrendingUp,
} from "@tabler/icons-react";
import { useFormatter, useTranslations } from "next-intl";
import { FC } from "react";

interface RefillTimelineStatsProps {
    consumption: number;
    costPer100km: number;
    distance: number;
    trendPercent: number | null;
    volume: number;
    prevPrice: number;
}

export const RefillTimelineStats: FC<RefillTimelineStatsProps> = ({
    consumption,
    costPer100km,
    distance,
    trendPercent,
    volume,
    prevPrice,
}) => {
    const t = useTranslations();
    const format = useFormatter();

    let trend = null;
    if (distance > 0 && trendPercent !== null) {
        if (Math.abs(trendPercent) < 0.1) {
            trend = { color: "gray", icon: IconMinus, label: "0.0%" };
        } else if (trendPercent < 0) {
            trend = {
                color: "green",
                icon: IconTrendingDown,
                label: `${Math.abs(trendPercent).toFixed(1)}%`,
            };
        } else {
            trend = {
                color: "red",
                icon: IconTrendingUp,
                label: `${trendPercent.toFixed(1)}%`,
            };
        }
    }

    return (
        <Box
            py="md"
            style={{ position: "relative", marginLeft: "28px" }}
        >
            <Box
                style={{
                    position: "absolute",
                    left: "-12px",
                    top: "-24px",
                    bottom: "-24px",
                    width: "4px",
                    zIndex: -1,
                    background:
                        "linear-gradient(to bottom, var(--mantine-color-blue-6), var(--mantine-color-blue-4))",
                    borderRadius: "4px",
                    opacity: 0.4,
                }}
            />
            {distance <= 0 ? (
                <Badge
                    color="gray"
                    size="md"
                    leftSection={<IconRoute size={12} />}
                >
                    0 km
                </Badge>
            ) : (
                <Flex
                    gap={{ base: "md", sm: "xl" }}
                    align="center"
                    wrap="wrap"
                >
                    <Tooltip
                        label={
                            <Code
                                bg="transparent"
                                c="inherit"
                            >
                                {`(${format.number(volume, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })} l / ${format.number(
                                    distance,
                                )} km) * 100 = ${format.number(consumption, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })} l/100km`}
                            </Code>
                        }
                        withArrow
                    >
                        <Stack
                            gap={0}
                            style={{ cursor: "help" }}
                        >
                            <Text
                                size="xs"
                                c="dimmed"
                                tt="uppercase"
                                fw={800}
                            >
                                {t("label.consumption")} / 100km
                            </Text>
                            <Group gap={4}>
                                <Text
                                    fw={700}
                                    c="blue"
                                    size="sm"
                                >
                                    {format.number(consumption, {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    })}
                                    &nbsp;l
                                </Text>
                                {trend && (
                                    <Badge
                                        color={trend.color}
                                        variant="light"
                                        size="sm"
                                        px={4}
                                        leftSection={<trend.icon size={10} />}
                                    >
                                        {trend.label}
                                    </Badge>
                                )}
                            </Group>
                        </Stack>
                    </Tooltip>
                    <Tooltip
                        label={
                            <Code
                                bg="transparent"
                                c="inherit"
                            >
                                {`${format.number(consumption, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })} l/100km * ${format.number(prevPrice, {
                                    style: "currency",
                                    currency: "EUR",
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 3,
                                })}/l = ${format.number(costPer100km, {
                                    style: "currency",
                                    currency: "EUR",
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}/100km`}
                            </Code>
                        }
                        withArrow
                    >
                        <Stack
                            gap={0}
                            style={{ cursor: "help" }}
                        >
                            <Text
                                size="xs"
                                c="dimmed"
                                tt="uppercase"
                                fw={800}
                            >
                                {t("label.cost-per-100km")}
                            </Text>
                            <Text
                                fw={700}
                                c="green"
                                size="sm"
                            >
                                {format.number(costPer100km, {
                                    style: "currency",
                                    currency: "EUR",
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}
                            </Text>
                        </Stack>
                    </Tooltip>
                    <Badge
                        color="blue"
                        size="md"
                        leftSection={<IconRoute size={12} />}
                    >
                        {format.number(distance)} km
                    </Badge>
                </Flex>
            )}
        </Box>
    );
};
