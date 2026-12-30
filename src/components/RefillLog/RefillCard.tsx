"use client";

import {
    ActionIcon,
    Card,
    Divider,
    Group,
    SimpleGrid,
    Stack,
    Text,
    Tooltip,
} from "@mantine/core";
import { IconEdit, IconGasStation, IconTrash } from "@tabler/icons-react";
import dayjs from "dayjs";
import { useFormatter, useTranslations } from "next-intl";
import { RefillEntry } from "@/model";
import { FC } from "react";

interface RefillCardProps {
    entry: RefillEntry;
    onEdit: (entry: RefillEntry) => void;
    onDelete: (id: string) => void;
}

export const RefillCard: FC<RefillCardProps> = ({
    entry,
    onEdit,
    onDelete,
}) => {
    const t = useTranslations();
    const format = useFormatter();

    return (
        <Card
            withBorder
            radius="md"
            p="md"
            shadow="sm"
        >
            <Group
                justify="space-between"
                align="flex-start"
                mb="xs"
            >
                <Stack gap={2}>
                    <Text
                        size="xs"
                        c="dimmed"
                        fw={700}
                        tt="uppercase"
                    >
                        {dayjs(entry.date).format(t("label.date-format"))}
                    </Text>
                    <Group gap="xs">
                        <IconGasStation
                            size={20}
                            color="var(--mantine-color-blue-filled)"
                        />
                        <Text
                            size="lg"
                            fw={900}
                        >
                            {format.number(entry.mileage)} km
                        </Text>
                    </Group>
                </Stack>
                <Group gap="xs">
                    <Tooltip label={t("label.edit-entry")}>
                        <ActionIcon
                            size="lg"
                            variant="light"
                            color="blue"
                            onClick={() => onEdit(entry)}
                            aria-label={t("label.edit-entry")}
                        >
                            <IconEdit size={16} />
                        </ActionIcon>
                    </Tooltip>
                    <Tooltip label={t("label.delete-entry")}>
                        <ActionIcon
                            size="lg"
                            variant="light"
                            color="red"
                            onClick={() => onDelete(entry.id)}
                            aria-label={t("label.delete-entry")}
                        >
                            <IconTrash size={16} />
                        </ActionIcon>
                    </Tooltip>
                </Group>
            </Group>

            <Divider
                variant="dashed"
                my="sm"
            />

            <SimpleGrid cols={{ base: 2, sm: 3 }}>
                <div>
                    <Text
                        size="xs"
                        c="dimmed"
                    >
                        {t("label.refill-quantity")}
                    </Text>
                    <Text fw={600}>
                        {format.number(entry.volume, {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 2,
                        })}{" "}
                        l
                    </Text>
                </div>
                <div>
                    <Text
                        size="xs"
                        c="dimmed"
                    >
                        {t("label.price-per-liter")}
                    </Text>
                    <Text fw={600}>
                        {format.number(entry.price, {
                            style: "currency",
                            currency: "EUR",
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 3,
                        })}
                    </Text>
                </div>
                <div>
                    <Text
                        size="xs"
                        c="dimmed"
                    >
                        {t("label.total-cost-refill")}
                    </Text>
                    <Text
                        fw={700}
                        c="blue"
                    >
                        {format.number(entry.totalPrice, {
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
