import {
    Button,
    Group,
    Modal,
    NumberInput,
    Select,
    Stack,
    Text,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { DatePickerInput } from "@mantine/dates";
import { useTranslations } from "next-intl";
import dayjs from "dayjs";
import React, { FC, useEffect } from "react";
import { RefillEntry } from "@/model";
import { useRefillLogStore } from "@/store/useRefillLogStore";
import { generateId } from "@/helper/id";
import { ALLOWED_DECIMAL_SEPARATORS } from "@/model/constants";

export interface RefillEntryModalProps {
    opened: boolean;
    onClose: () => void;
    entryToEdit: RefillEntry | null;
    activeCarId: string;
    carOptions: { value: string; label: string }[];
    lastMileage: number;
}

export const RefillEntryModal: FC<RefillEntryModalProps> = ({
    opened,
    onClose,
    entryToEdit,
    activeCarId,
    carOptions,
    lastMileage,
}) => {
    const t = useTranslations();
    const addEntry = useRefillLogStore((state) => state.addEntry);
    const updateEntry = useRefillLogStore((state) => state.updateEntry);

    const form = useForm<{
        date: Date | null;
        mileage: number;
        volume: number;
        price: number;
        totalPrice: number;
        carId: string;
    }>({
        initialValues: {
            date: new Date(),
            mileage: 0,
            volume: 0,
            price: 0,
            totalPrice: 0,
            carId: activeCarId,
        },
        validate: {
            date: (value) =>
                !value ? t("label.value-greater-than-zero") : null,
            mileage: (value) =>
                value < 0 ? t("label.value-greater-than-zero") : null,
            volume: (value) =>
                value <= 0 ? t("label.value-greater-than-zero") : null,
            price: (value) =>
                value <= 0 ? t("label.value-greater-than-zero") : null,
            totalPrice: (value) =>
                value <= 0 ? t("label.value-greater-than-zero") : null,
            carId: (value) => (!value ? t("label.select-car") : null),
        },
    });

    useEffect(() => {
        if (opened) {
            if (entryToEdit) {
                form.setValues({
                    date: dayjs(entryToEdit.date).toDate(),
                    mileage: entryToEdit.mileage,
                    volume: entryToEdit.volume,
                    price: entryToEdit.price,
                    totalPrice: entryToEdit.totalPrice,
                    carId: entryToEdit.carId,
                });
            } else {
                form.setValues({
                    date: new Date(),
                    mileage: lastMileage,
                    volume: 0,
                    price: 0,
                    totalPrice: 0,
                    carId: activeCarId,
                });
            }
        } else {
            form.reset();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [opened, entryToEdit, activeCarId, lastMileage]);

    const handleSubmit = (values: {
        date: Date | null;
        mileage: number;
        volume: number;
        price: number;
        totalPrice: number;
        carId: string;
    }) => {
        const entryData = {
            ...values,
            date: dayjs(values.date).format("YYYY-MM-DD"),
        };

        if (entryToEdit) {
            updateEntry({
                ...entryData,
                id: entryToEdit.id,
            } as RefillEntry);
        } else {
            const newEntry: RefillEntry = {
                ...entryData,
                id: generateId(),
            } as RefillEntry;
            addEntry(newEntry);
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
                        required
                        allowDeselect={false}
                    />
                    <DatePickerInput
                        label={t("label.date")}
                        {...form.getInputProps("date")}
                        valueFormat={t("label.date-format")}
                        required
                    />

                    <NumberInput
                        label={t("label.mileage")}
                        suffix=" km"
                        {...form.getInputProps("mileage")}
                        required
                    />

                    <NumberInput
                        label={t("label.refill-quantity")}
                        suffix=" l"
                        decimalScale={2}
                        allowedDecimalSeparators={ALLOWED_DECIMAL_SEPARATORS}
                        {...form.getInputProps("volume")}
                        onChange={(val) => {
                            const volume = Number(val);
                            form.setFieldValue("volume", volume);
                            if (volume > 0) {
                                const { price, totalPrice } = form.values;
                                if (
                                    price > 0 &&
                                    (!totalPrice || totalPrice === 0)
                                ) {
                                    form.setFieldValue(
                                        "totalPrice",
                                        Number((volume * price).toFixed(2)),
                                    );
                                } else if (
                                    totalPrice > 0 &&
                                    (!price || price === 0)
                                ) {
                                    form.setFieldValue(
                                        "price",
                                        Number(
                                            (totalPrice / volume).toFixed(3),
                                        ),
                                    );
                                } else if (price > 0 && totalPrice > 0) {
                                    form.setFieldValue(
                                        "totalPrice",
                                        Number((volume * price).toFixed(2)),
                                    );
                                }
                            }
                        }}
                        required
                    />
                    <Group
                        align="stretch"
                        gap="xs"
                    >
                        <div style={{ flex: 1 }}>
                            <NumberInput
                                label={t("label.price-per-liter")}
                                suffix=" €"
                                decimalScale={3}
                                allowedDecimalSeparators={
                                    ALLOWED_DECIMAL_SEPARATORS
                                }
                                {...form.getInputProps("price")}
                                onChange={(val) => {
                                    const price = Number(val);
                                    form.setFieldValue("price", price);
                                    const { volume } = form.values;
                                    if (volume > 0 && price > 0) {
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
                            style={{
                                transform: "rotate(-90deg)",
                                alignSelf: "center",
                            }}
                        >
                            {t("text.or")}
                        </Text>
                        <div style={{ flex: 1 }}>
                            <NumberInput
                                label={t("label.total-cost-refill")}
                                suffix=" €"
                                decimalScale={2}
                                allowedDecimalSeparators={
                                    ALLOWED_DECIMAL_SEPARATORS
                                }
                                {...form.getInputProps("totalPrice")}
                                onChange={(val) => {
                                    const totalPrice = Number(val);
                                    form.setFieldValue(
                                        "totalPrice",
                                        totalPrice,
                                    );
                                    const { volume } = form.values;
                                    if (volume > 0 && totalPrice > 0) {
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
