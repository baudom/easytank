"use client";

import { FC, memo } from "react";
import { Modal } from "@mantine/core";
import { useCarStore } from "@/store/useCarStore";
import { useShallow } from "zustand/react/shallow";
import CarConfigurationForm from "./Form";
import { useTranslations } from "next-intl";

const CarConfiguration: FC = () => {
    const { modalOpened, hideModal } = useCarStore(
        useShallow((state) => ({
            modalOpened: state.modalOpened,
            hideModal: state.hideModal,
        })),
    );
    const t = useTranslations();

    return (
        <Modal
            opened={modalOpened}
            onClose={hideModal}
            title={t("label.configure-car")}
            size="md"
        >
            <CarConfigurationForm />
        </Modal>
    );
};

export default memo(CarConfiguration);
