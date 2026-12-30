"use client";

import { ActionIcon, Menu, rem, Tooltip } from "@mantine/core";
import {
    IconDatabaseCog,
    IconDownload,
    IconTrash,
    IconUpload,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { ChangeEvent, FC, useCallback, useRef } from "react";

interface ManagementMenuProps {
    onExport: () => void;
    onImport: (file: File) => void;
    onReset: () => void;
    canExport: boolean;
    canReset: boolean;
}

export const ManagementMenu: FC<ManagementMenuProps> = ({
    onExport,
    onImport,
    onReset,
    canExport,
    canReset,
}) => {
    const t = useTranslations();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleImportChange = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            if (file) {
                onImport(file);
            }
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        },
        [onImport],
    );

    return (
        <>
            <input
                type="file"
                accept=".json"
                style={{ display: "none" }}
                ref={fileInputRef}
                onChange={handleImportChange}
            />
            <Menu
                shadow="md"
                width={200}
                position="bottom-end"
            >
                <Menu.Target>
                    <Tooltip label={t("label.data-management")}>
                        <ActionIcon
                            variant="light"
                            size="xl"
                            color="gray"
                            aria-label={t("label.data-management")}
                        >
                            <IconDatabaseCog
                                style={{ width: rem(18), height: rem(18) }}
                                stroke={1.5}
                            />
                        </ActionIcon>
                    </Tooltip>
                </Menu.Target>

                <Menu.Dropdown>
                    <Menu.Label>{t("label.data-management")}</Menu.Label>
                    <Menu.Item
                        leftSection={<IconDownload size={14} />}
                        onClick={onExport}
                        disabled={!canExport}
                    >
                        {t("action.export")}
                    </Menu.Item>
                    <Menu.Item
                        leftSection={<IconUpload size={14} />}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        {t("action.import")}
                    </Menu.Item>
                    <Menu.Divider />
                    <Menu.Item
                        color="red"
                        leftSection={<IconTrash size={14} />}
                        onClick={onReset}
                        disabled={!canReset}
                    >
                        {t("action.reset")}
                    </Menu.Item>
                </Menu.Dropdown>
            </Menu>
        </>
    );
};
