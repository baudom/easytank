"use client";

import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { useTranslations } from "next-intl";
import React, { FC } from "react";

export interface ResetConfirmationModalProps {
    opened: boolean;
    onClose: () => void;
    onConfirm: () => void;
    carName: string;
    entryCount: number;
}

export const ResetConfirmationModal: FC<ResetConfirmationModalProps> = ({
    opened,
    onClose,
    onConfirm,
    carName,
    entryCount,
}) => {
    const t = useTranslations();

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={t("label.reset-log")}
        >
            <Stack>
                <Text size="sm">
                    {t.rich("label.reset-confirmation", {
                        carName,
                        count: entryCount,
                        b: (chunks) => <b>{chunks}</b>,
                    })}
                </Text>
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
