"use client";

import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { useTranslations } from "next-intl";
import React, { FC } from "react";

export type ImportSummary = {
    carCount: number;
    entryCount: number;
};

export interface ImportConfirmationModalProps {
    opened: boolean;
    onClose: () => void;
    onConfirm: () => void;
    summary: ImportSummary | null;
}

export const ImportConfirmationModal: FC<ImportConfirmationModalProps> = ({
    opened,
    onClose,
    onConfirm,
    summary,
}) => {
    const t = useTranslations();

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={t("action.import")}
        >
            <Stack>
                {summary && (
                    <Text size="sm">
                        {t("label.import-confirmation", {
                            carCount: summary.carCount,
                            entryCount: summary.entryCount,
                        })}
                    </Text>
                )}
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
