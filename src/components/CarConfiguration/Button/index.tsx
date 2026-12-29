"use client";

import { FC, useCallback } from "react";
import { IconCar } from "@tabler/icons-react";
import { ActionIcon, Tooltip, rem } from "@mantine/core";
import { useCarStore } from "@/store/useCarStore";
import useTracking from "@/hooks/useTracking";
import { useTranslations } from "next-intl";

type CarConfigurationButtonProps = {
    size?: string | number;
};

const CarConfigurationButton: FC<CarConfigurationButtonProps> = ({
    size = "xl",
}) => {
    const showModal = useCarStore((state) => state.showModal);
    const { trackEvent } = useTracking();
    const t = useTranslations();

    const handleClick = useCallback(() => {
        showModal();
        void trackEvent("configure-car");
    }, [showModal, trackEvent]);

    return (
        <Tooltip label={t("label.configure-car")}>
            <ActionIcon
                size={size}
                variant="gradient"
                onClick={handleClick}
                aria-label={t("label.configure-car")}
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
