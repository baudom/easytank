"use client";

import { FC } from "react";
import { IconCar } from "@tabler/icons-react";
import { ActionIcon, Tooltip, rem } from "@mantine/core";
import { useCarStore } from "@/store/useCarStore";
import { useTranslations } from "next-intl";

type CarConfigurationButtonProps = {
    size?: string | number;
};

const CarConfigurationButton: FC<CarConfigurationButtonProps> = ({
    size = "xl",
}) => {
    const showModal = useCarStore((state) => state.showModal);
    const t = useTranslations();

    return (
        <Tooltip label={t("label.configure-car")}>
            <ActionIcon
                size={size}
                variant="gradient"
                onClick={showModal}
            >
                <IconCar
                    style={{ width: rem(18), height: rem(18) }}
                    stroke={1.5}
                />
            </ActionIcon>
        </Tooltip>
    );
};

export default CarConfigurationButton;
