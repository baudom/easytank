"use client";

import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { useTranslations } from "next-intl";
import React, { FC } from "react";

export interface DeleteConfirmationModalProps {
    opened: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export const DeleteConfirmationModal: FC<DeleteConfirmationModalProps> = ({
    opened,
    onClose,
    onConfirm,
}) => {
    const t = useTranslations();

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={t("label.delete-entry")}
        >
            <Stack>
                <Text size="sm">{t("label.delete-confirmation")}</Text>
                <Group justify="space-between">
                    <Button
                        variant="subtle"
                        onClick={onClose}
                    >
                        {t("action.cancel")}
                    </Button>
                    <Button
                        color="red"
                        onClick={onConfirm}
                    >
                        {t("action.delete")}
                    </Button>
                </Group>
            </Stack>
        </Modal>
    );
};
