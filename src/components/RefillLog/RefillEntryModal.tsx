"use client";

import {
    Button,
    Group,
    Modal,
    NumberInput,
    rem,
    Select,
    Stack,
    Text,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { DatePickerInput } from "@mantine/dates";
import { useFormatter, useTranslations } from "next-intl";
import dayjs from "dayjs";
import React, { FC, useEffect, useMemo, useRef } from "react";
import { RefillEntry } from "@/model";
import { useRefillLogStore } from "@/store/useRefillLogStore";
import { useCarStore } from "@/store/useCarStore";
import { generateId } from "@/helper/id";
import { getLastMileageForCar } from "@/helper/refill";
import { ALLOWED_DECIMAL_SEPARATORS } from "@/model/constants";

export interface RefillEntryModalProps {
    opened: boolean;
    onClose: () => void;
    entryToEdit: RefillEntry | null;
    activeCarId: string;
    carOptions: { value: string; label: string }[];
}

type RefillEntryFormValues = {
    date: string | null;
    mileage: number | string;
    volume: number | string;
    price: number | string;
    totalPrice: number | string;
    carId: string;
};

const parseNumeric = (value: number | string): number | null => {
    if (value === "") return null;
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
};

export const RefillEntryModal: FC<RefillEntryModalProps> = ({
    opened,
    onClose,
    entryToEdit,
    activeCarId,
    carOptions,
}) => {
    const t = useTranslations();
    const format = useFormatter();
    const log = useRefillLogStore((state) => state.log);
    const addEntry = useRefillLogStore((state) => state.addEntry);
    const updateEntry = useRefillLogStore((state) => state.updateEntry);
    const setActiveCarId = useCarStore((state) => state.setActiveCarId);
    const lastEditedCostFieldRef = useRef<"price" | "totalPrice">("price");

    const form = useForm<RefillEntryFormValues>({
        initialValues: {
            date: dayjs().format("YYYY-MM-DD"),
            mileage: "",
            volume: "",
            price: "",
            totalPrice: "",
            carId: activeCarId,
        },
        validate: {
            date: (value) => (!value ? t("label.date-required") : null),
            mileage: (value, values) => {
                const num = parseNumeric(value);
                if (num === null || num < 0) {
                    return t("label.value-required");
                }
                const isDuplicate = log.some(
                    (entry) =>
                        entry.carId === values.carId &&
                        entry.mileage === num &&
                        entry.id !== entryToEdit?.id,
                );
                return isDuplicate ? t("label.duplicate-mileage") : null;
            },
            volume: (value) => {
                const num = parseNumeric(value);
                return num === null || num <= 0
                    ? t("label.value-greater-than-zero")
                    : null;
            },
            price: (value) => {
                const num = parseNumeric(value);
                return num === null || num <= 0
                    ? t("label.value-greater-than-zero")
                    : null;
            },
            totalPrice: (value) => {
                const num = parseNumeric(value);
                return num === null || num <= 0
                    ? t("label.value-greater-than-zero")
                    : null;
            },
            carId: (value) => (!value ? t("label.select-car") : null),
        },
    });

    // Read latest log from store so edits elsewhere don't reset an open form
    useEffect(() => {
        if (opened) {
            lastEditedCostFieldRef.current = "price";
            if (entryToEdit) {
                form.setValues({
                    date: entryToEdit.date,
                    mileage: entryToEdit.mileage,
                    volume: entryToEdit.volume,
                    price: entryToEdit.price,
                    totalPrice: entryToEdit.totalPrice,
                    carId: entryToEdit.carId,
                });
            } else {
                const lastCarMileage = getLastMileageForCar(
                    useRefillLogStore.getState().log,
                    activeCarId,
                );
                form.setValues({
                    date: dayjs().format("YYYY-MM-DD"),
                    mileage: lastCarMileage ?? "",
                    volume: "",
                    price: "",
                    totalPrice: "",
                    carId: activeCarId,
                });
            }
            form.clearErrors();
        } else {
            form.reset();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [opened, entryToEdit, activeCarId]);

    const selectedCarLastMileage = useMemo(
        () => getLastMileageForCar(log, form.values.carId),
        [log, form.values.carId],
    );

    const handleSubmit = (values: RefillEntryFormValues) => {
        const entry: RefillEntry = {
            id: entryToEdit ? entryToEdit.id : generateId(),
            carId: values.carId,
            date: values.date
                ? dayjs(values.date).format("YYYY-MM-DD")
                : dayjs().format("YYYY-MM-DD"),
            mileage: Number(values.mileage),
            volume: Number(values.volume),
            price: Number(values.price),
            totalPrice: Number(values.totalPrice),
        };

        if (entryToEdit) {
            updateEntry(entry);
        } else {
            addEntry(entry);
            if (entry.carId !== activeCarId) {
                setActiveCarId(entry.carId);
            }
        }
        onClose();
    };

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={entryToEdit ? t("label.edit-entry") : t("label.add-entry")}
        >
            <form onSubmit={form.onSubmit(handleSubmit)}>
                <Stack>
                    <Select
                        label={t("label.car")}
                        data={carOptions}
                        {...form.getInputProps("carId")}
                        onChange={(val) => {
                            if (!val) return;
                            form.setFieldValue("carId", val);
                            if (!entryToEdit) {
                                const nextLastMileage = getLastMileageForCar(
                                    log,
                                    val,
                                );
                                form.setFieldValue(
                                    "mileage",
                                    nextLastMileage ?? "",
                                );
                            }
                        }}
                        required
                        allowDeselect={false}
                    />
                    <DatePickerInput
                        label={t("label.date")}
                        placeholder={t("label.date-format")}
                        {...form.getInputProps("date")}
                        valueFormat={t("label.date-format")}
                        required
                    />

                    <NumberInput
                        label={t("label.mileage")}
                        placeholder={
                            selectedCarLastMileage !== null
                                ? String(selectedCarLastMileage)
                                : "50000"
                        }
                        description={
                            !entryToEdit && selectedCarLastMileage !== null
                                ? t("label.last-mileage", {
                                      mileage: format.number(
                                          selectedCarLastMileage,
                                      ),
                                  })
                                : undefined
                        }
                        suffix=" km"
                        {...form.getInputProps("mileage")}
                        required
                    />

                    <NumberInput
                        label={t("label.refill-quantity")}
                        placeholder={format.number(45, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                        suffix=" l"
                        decimalScale={2}
                        allowedDecimalSeparators={ALLOWED_DECIMAL_SEPARATORS}
                        {...form.getInputProps("volume")}
                        onChange={(val) => {
                            form.setFieldValue("volume", val);
                            const volume = parseNumeric(val);
                            if (volume === null || volume <= 0) return;

                            const price = parseNumeric(form.values.price);
                            const totalPrice = parseNumeric(
                                form.values.totalPrice,
                            );

                            if (
                                lastEditedCostFieldRef.current ===
                                    "totalPrice" &&
                                totalPrice !== null &&
                                totalPrice > 0
                            ) {
                                form.setFieldValue(
                                    "price",
                                    Number((totalPrice / volume).toFixed(3)),
                                );
                            } else if (price !== null && price > 0) {
                                form.setFieldValue(
                                    "totalPrice",
                                    Number((volume * price).toFixed(2)),
                                );
                            } else if (totalPrice !== null && totalPrice > 0) {
                                form.setFieldValue(
                                    "price",
                                    Number((totalPrice / volume).toFixed(3)),
                                );
                            }
                        }}
                        required
                    />
                    <Group
                        align="flex-start"
                        gap="xs"
                        wrap="nowrap"
                    >
                        <div style={{ flex: 1 }}>
                            <NumberInput
                                label={t("label.price-per-liter")}
                                placeholder={format.number(1.759, {
                                    minimumFractionDigits: 3,
                                    maximumFractionDigits: 3,
                                })}
                                suffix=" €"
                                decimalScale={3}
                                allowedDecimalSeparators={
                                    ALLOWED_DECIMAL_SEPARATORS
                                }
                                {...form.getInputProps("price")}
                                onChange={(val) => {
                                    lastEditedCostFieldRef.current = "price";
                                    form.setFieldValue("price", val);
                                    const price = parseNumeric(val);
                                    const volume = parseNumeric(
                                        form.values.volume,
                                    );
                                    if (
                                        volume !== null &&
                                        volume > 0 &&
                                        price !== null &&
                                        price > 0
                                    ) {
                                        form.setFieldValue(
                                            "totalPrice",
                                            Number((volume * price).toFixed(2)),
                                        );
                                    }
                                }}
                                required
                            />
                        </div>
                        <Text
                            size="xs"
                            c="dimmed"
                            mt={rem(32)}
                        >
                            {t("text.or")}
                        </Text>
                        <div style={{ flex: 1 }}>
                            <NumberInput
                                label={t("label.total-cost-refill")}
                                placeholder={format.number(79.16, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}
                                suffix=" €"
                                decimalScale={2}
                                allowedDecimalSeparators={
                                    ALLOWED_DECIMAL_SEPARATORS
                                }
                                {...form.getInputProps("totalPrice")}
                                onChange={(val) => {
                                    lastEditedCostFieldRef.current =
                                        "totalPrice";
                                    form.setFieldValue("totalPrice", val);
                                    const totalPrice = parseNumeric(val);
                                    const volume = parseNumeric(
                                        form.values.volume,
                                    );
                                    if (
                                        volume !== null &&
                                        volume > 0 &&
                                        totalPrice !== null &&
                                        totalPrice > 0
                                    ) {
                                        form.setFieldValue(
                                            "price",
                                            Number(
                                                (totalPrice / volume).toFixed(
                                                    3,
                                                ),
                                            ),
                                        );
                                    }
                                }}
                                required
                            />
                        </div>
                    </Group>
                    <Button
                        type="submit"
                        mt="md"
                        variant="gradient"
                    >
                        {t("action.save")}
                    </Button>
                </Stack>
            </form>
        </Modal>
    );
};
