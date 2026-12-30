"use client";

import { FC, memo, useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "@mantine/form";
import { CarConfiguration } from "@/model";
import {
    ActionIcon,
    Alert,
    Button,
    Checkbox,
    Divider,
    Group,
    NumberInput,
    rem,
    Select,
    Stack,
    Text,
    TextInput,
    Tooltip,
} from "@mantine/core";
import { DEFAULT_CAR, useActiveCar, useCarStore } from "@/store/useCarStore";
import { useRefillLogStore } from "@/store/useRefillLogStore";
import { useShallow } from "zustand/react/shallow";
import {
    IconInfoSquareRounded,
    IconPlus,
    IconTrash,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { ALLOWED_DECIMAL_SEPARATORS } from "@/model/constants";

type CarFormValues = {
    id: string;
    name: string;
    averageConsumption100Km: number | "";
    refillVolume: number | "";
    inclusiveReturnTravel: boolean;
    rydFuelDiscount: number | "";
};

const EMPTY_FORM_VALUES: CarFormValues = {
    id: "",
    name: "",
    averageConsumption100Km: "",
    refillVolume: "",
    inclusiveReturnTravel: true,
    rydFuelDiscount: "",
};

const toFormValues = (
    car: CarConfiguration,
    fallbackName: string,
): CarFormValues => ({
    id: car.id,
    name: car.name || fallbackName,
    averageConsumption100Km: car.averageConsumption100Km ?? "",
    refillVolume: car.refillVolume ?? "",
    inclusiveReturnTravel: car.inclusiveReturnTravel,
    rydFuelDiscount: car.rydFuelDiscount ?? "",
});

const parseOptionalPositive = (value: number | ""): number | undefined => {
    if (value === "") return undefined;
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return undefined;
    return num;
};

const CarConfigurationForm: FC = () => {
    const { cars, setActiveCarId, addCar, updateCar, deleteCar, hideModal } =
        useCarStore(
            useShallow((state) => ({
                cars: state.cars,
                setActiveCarId: state.setActiveCarId,
                addCar: state.addCar,
                updateCar: state.updateCar,
                deleteCar: state.deleteCar,
                hideModal: state.hideModal,
            })),
        );
    const carConfig = useActiveCar();
    const activeCarEntryCount = useRefillLogStore(
        (state) => state.log.filter((e) => e.carId === carConfig.id).length,
    );
    const t = useTranslations();
    const [isAdding, setIsAdding] = useState(false);
    const [confirmingDelete, setConfirmingDelete] = useState(false);

    const assertOptionalPositive = (value: number | "" | undefined) => {
        if (value === "" || value === undefined) return null;
        return Number(value) <= 0 ? t("label.value-greater-than-zero") : null;
    };

    const form = useForm<CarFormValues>({
        initialValues: toFormValues(carConfig, t("label.my-car")),
        validateInputOnChange: true,
        validate: {
            name: (value) =>
                value.trim().length < 2 ? t("label.value-too-short") : null,
            averageConsumption100Km: assertOptionalPositive,
            refillVolume: assertOptionalPositive,
            rydFuelDiscount: (value) =>
                value === 0 ? null : assertOptionalPositive(value),
        },
    });

    // Reset form values only when switching cars or leaving add mode
    useEffect(() => {
        if (!isAdding) {
            form.setValues(toFormValues(carConfig, t("label.my-car")));
            form.clearErrors();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [carConfig, isAdding]);

    const handleCarChange = useCallback(
        (id: string | null) => {
            if (!id) return;
            setIsAdding(false);
            setConfirmingDelete(false);
            setActiveCarId(id);
        },
        [setActiveCarId],
    );

    const handleStartAdding = useCallback(() => {
        setIsAdding(true);
        setConfirmingDelete(false);
        form.setValues(EMPTY_FORM_VALUES);
        form.clearErrors();
    }, [form]);

    const handleCancelAdding = useCallback(() => {
        setIsAdding(false);
        form.setValues(toFormValues(carConfig, t("label.my-car")));
        form.clearErrors();
    }, [carConfig, form, t]);

    const handleConfirmDelete = useCallback(() => {
        deleteCar(carConfig.id);
        setConfirmingDelete(false);
        hideModal();
    }, [carConfig.id, deleteCar, hideModal]);

    const handleSubmit = useCallback(
        (values: CarFormValues) => {
            const cleanedValues: Omit<CarConfiguration, "id"> = {
                name: values.name.trim(),
                averageConsumption100Km: parseOptionalPositive(
                    values.averageConsumption100Km,
                ),
                refillVolume: parseOptionalPositive(values.refillVolume),
                inclusiveReturnTravel: !!values.inclusiveReturnTravel,
                rydFuelDiscount: parseOptionalPositive(values.rydFuelDiscount),
            };

            if (isAdding) {
                addCar(cleanedValues);
                setIsAdding(false);
            } else {
                updateCar({ ...cleanedValues, id: carConfig.id });
            }
            hideModal();
        },
        [addCar, carConfig.id, hideModal, isAdding, updateCar],
    );

    const carOptions = useMemo(() => {
        if (cars.length === 0) {
            return [{ value: DEFAULT_CAR.id, label: t("label.my-car") }];
        }
        return cars.map((c) => ({
            value: c.id,
            label: c.name || t("label.my-car"),
        }));
    }, [cars, t]);

    return (
        <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack>
                <Group
                    align="flex-end"
                    gap="xs"
                    wrap="nowrap"
                >
                    <Select
                        style={{ flex: 1 }}
                        label={t("label.select-car")}
                        data={carOptions}
                        value={isAdding ? null : carConfig.id}
                        placeholder={isAdding ? t("label.add-car") : undefined}
                        onChange={handleCarChange}
                        allowDeselect={false}
                        disabled={isAdding}
                    />
                    <Tooltip label={t("label.add-car")}>
                        <ActionIcon
                            size="input-sm"
                            variant={isAdding ? "filled" : "light"}
                            onClick={handleStartAdding}
                            disabled={isAdding}
                            aria-label={t("label.add-car")}
                        >
                            <IconPlus size={18} />
                        </ActionIcon>
                    </Tooltip>
                </Group>

                <Divider
                    label={isAdding ? t("label.add-car") : t("label.edit-car")}
                    labelPosition="center"
                    my="sm"
                />

                <TextInput
                    label={t("label.car-name")}
                    placeholder={t("label.car-name-placeholder")}
                    {...form.getInputProps("name")}
                    required
                />

                <Group
                    gap="sm"
                    wrap="nowrap"
                >
                    <IconInfoSquareRounded
                        style={{
                            width: rem(18),
                            height: rem(18),
                            flexShrink: 0,
                        }}
                    />
                    <Text size="xs">{t("text.car-calculation-optional")}</Text>
                </Group>

                <NumberInput
                    label={t("label.average-fuel-consumption")}
                    placeholder="5,8"
                    decimalScale={2}
                    allowedDecimalSeparators={ALLOWED_DECIMAL_SEPARATORS}
                    min={0.01}
                    {...form.getInputProps("averageConsumption100Km")}
                />
                <NumberInput
                    label={t("label.refill-quantity")}
                    placeholder="20"
                    decimalScale={2}
                    allowedDecimalSeparators={ALLOWED_DECIMAL_SEPARATORS}
                    min={0.01}
                    {...form.getInputProps("refillVolume")}
                />
                <NumberInput
                    label={t("label.ryd-fuel-discount")}
                    placeholder="0.03"
                    decimalScale={2}
                    allowedDecimalSeparators={ALLOWED_DECIMAL_SEPARATORS}
                    min={0}
                    step={0.01}
                    suffix=" €"
                    {...form.getInputProps("rydFuelDiscount")}
                />
                <Checkbox
                    label={t("label.calculate-return-travel")}
                    {...form.getInputProps("inclusiveReturnTravel", {
                        type: "checkbox",
                    })}
                />

                {confirmingDelete ? (
                    <Alert
                        color="red"
                        variant="light"
                    >
                        <Text size="sm">
                            {t.rich(
                                activeCarEntryCount > 0
                                    ? "label.delete-car-with-entries-confirmation"
                                    : "label.delete-car-confirmation",
                                {
                                    carName:
                                        carConfig.name || t("label.my-car"),
                                    count: activeCarEntryCount,
                                    b: (chunks) => <b>{chunks}</b>,
                                },
                            )}
                        </Text>
                        <Group
                            justify="space-between"
                            mt="sm"
                        >
                            <Button
                                variant="subtle"
                                onClick={() => setConfirmingDelete(false)}
                            >
                                {t("action.cancel")}
                            </Button>
                            <Button
                                color="red"
                                onClick={handleConfirmDelete}
                            >
                                {t("action.delete")}
                            </Button>
                        </Group>
                    </Alert>
                ) : (
                    <Group justify="space-between">
                        {isAdding && (
                            <Button
                                variant="subtle"
                                onClick={handleCancelAdding}
                            >
                                {t("action.cancel")}
                            </Button>
                        )}
                        {!isAdding && cars.length > 1 && (
                            <Button
                                variant="subtle"
                                color="red"
                                leftSection={<IconTrash size={16} />}
                                onClick={() => setConfirmingDelete(true)}
                            >
                                {t("action.delete")}
                            </Button>
                        )}
                        <Button
                            type="submit"
                            style={{
                                flex:
                                    isAdding || cars.length > 1 ? undefined : 1,
                            }}
                            variant="gradient"
                        >
                            {isAdding ? t("label.add-car") : t("action.save")}
                        </Button>
                    </Group>
                )}
            </Stack>
        </form>
    );
};

export default memo(CarConfigurationForm);
