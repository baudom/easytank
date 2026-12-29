import { FC, memo, useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "@mantine/form";
import { CarConfiguration } from "@/model";
import {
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
} from "@mantine/core";
import { DEFAULT_CAR, useActiveCar, useCarStore } from "@/store/useCarStore";
import { useShallow } from "zustand/react/shallow";
import { IconInfoSquareRounded, IconTrash } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { ALLOWED_DECIMAL_SEPARATORS } from "@/model/constants";

const CarConfigurationForm: FC = () => {
    const {
        cars,
        activeCarId,
        setActiveCarId,
        addCar,
        updateCar,
        deleteCar,
        hideModal,
    } = useCarStore(
        useShallow((state) => ({
            cars: state.cars,
            activeCarId: state.activeCarId,
            setActiveCarId: state.setActiveCarId,
            addCar: state.addCar,
            updateCar: state.updateCar,
            deleteCar: state.deleteCar,
            hideModal: state.hideModal,
        })),
    );
    const carConfig = useActiveCar();
    const t = useTranslations();
    const [isAdding, setIsAdding] = useState(false);

    const assertPositiveValue = (value: number | undefined) =>
        !value || value <= 0 ? t("label.value-greater-than-zero") : null;

    const assertPositiveOptionalValue = (
        value: number | undefined | unknown,
    ) =>
        value === undefined || value === "" || value === 0
            ? null
            : assertPositiveValue(value as number);

    const form = useForm<CarConfiguration>({
        initialValues: carConfig,
        validateInputOnChange: true,
        validate: {
            name: (value) =>
                value.length < 2 ? t("label.value-too-short") : null,
            averageConsumption100Km: assertPositiveValue,
            refillVolume: assertPositiveValue,
            rydFuelDiscount: assertPositiveOptionalValue,
        },
    });

    // Update form values only when the active car actually changes
    useEffect(() => {
        if (!isAdding) {
            form.setValues(carConfig);
        }
        // We purposefully only want to reset the form when carConfig changes from the store
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [carConfig.id, isAdding]);

    const handleCarChange = useCallback(
        (id: string | null) => {
            if (id === "add") {
                setIsAdding(true);
                form.setValues({
                    id: "",
                    name: "",
                    inclusiveReturnTravel: true,
                    averageConsumption100Km: undefined,
                    refillVolume: undefined,
                    rydFuelDiscount: undefined,
                });
            } else if (id) {
                setIsAdding(false);
                setActiveCarId(id);
            }
        },
        [form, setActiveCarId],
    );

    const handleSubmit = useCallback(
        (values: CarConfiguration) => {
            const cleanedValues = {
                ...values,
                averageConsumption100Km: Number(values.averageConsumption100Km),
                refillVolume: Number(values.refillVolume),
                inclusiveReturnTravel: !!values.inclusiveReturnTravel,
                rydFuelDiscount: values.rydFuelDiscount
                    ? Number(values.rydFuelDiscount)
                    : undefined,
            };

            if (isAdding) {
                addCar(cleanedValues);
                setIsAdding(false);
            } else {
                updateCar(cleanedValues);
            }
            hideModal();
        },
        [addCar, hideModal, isAdding, updateCar],
    );

    const carOptions = useMemo(() => {
        const options = cars.map((c) => ({ value: c.id, label: c.name }));

        // Ensure the activeCarId (or DEFAULT_CAR) is always in the options
        // to prevent Mantine Select from triggering unnecessary updates
        if (cars.length === 0) {
            options.push({ value: DEFAULT_CAR.id, label: DEFAULT_CAR.name });
        }

        options.push({ value: "add", label: `+ ${t("label.add-car")}` });
        return options;
    }, [cars, t]);

    return (
        <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack>
                <Select
                    label={t("label.select-car")}
                    data={carOptions}
                    value={isAdding ? "add" : activeCarId}
                    onChange={handleCarChange}
                    allowDeselect={false}
                />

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

                <Group gap="sm">
                    <IconInfoSquareRounded
                        style={{ width: rem(18), height: rem(18) }}
                    />
                    <Text size="xs">{t("text.calculation-availability")}</Text>
                </Group>

                <NumberInput
                    label={t("label.average-fuel-consumption")}
                    placeholder="5,8"
                    decimalScale={2}
                    allowedDecimalSeparators={ALLOWED_DECIMAL_SEPARATORS}
                    withAsterisk
                    min={0.01}
                    {...form.getInputProps("averageConsumption100Km")}
                />
                <NumberInput
                    label={t("label.refill-quantity")}
                    placeholder="20"
                    decimalScale={2}
                    allowedDecimalSeparators={ALLOWED_DECIMAL_SEPARATORS}
                    withAsterisk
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
                <Group justify="space-between">
                    {!isAdding && cars.length > 1 && (
                        <Button
                            variant="subtle"
                            color="red"
                            leftSection={<IconTrash size={16} />}
                            onClick={() => {
                                deleteCar(activeCarId);
                                hideModal();
                            }}
                        >
                            {t("action.delete")}
                        </Button>
                    )}
                    <Button
                        type="submit"
                        style={{
                            flex: !isAdding && cars.length > 1 ? undefined : 1,
                        }}
                        variant="gradient"
                    >
                        {isAdding ? t("label.add-car") : t("action.save")}
                    </Button>
                </Group>
            </Stack>
        </form>
    );
};

export default memo(CarConfigurationForm);
