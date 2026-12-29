import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { useTranslations } from "next-intl";
import React, { FC } from "react";

export interface ImportConfirmationModalProps {
    opened: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export const ImportConfirmationModal: FC<ImportConfirmationModalProps> = ({
    opened,
    onClose,
    onConfirm,
}) => {
    const t = useTranslations();

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={t("action.import")}
        >
            <Stack>
                <Text size="sm">{t("label.import-confirmation")}</Text>
                <Group justify="space-between">
                    <Button
                        variant="subtle"
                        onClick={onClose}
                    >
                        {t("action.cancel")}
                    </Button>
                    <Button
                        variant="gradient"
                        onClick={onConfirm}
                    >
                        {t("action.import")}
                    </Button>
                </Group>
            </Stack>
        </Modal>
    );
};
