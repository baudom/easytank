"use client";

import { FC, memo, useCallback, useEffect, useState } from "react";
import {
    Button,
    Modal,
    ScrollArea,
    TypographyStylesProvider,
} from "@mantine/core";
import { useAppStore } from "@/store/useAppStore";
import { useTranslations } from "next-intl";
import ReactMarkdown from "react-markdown";
import { PAYLOAD_OPEN_RELEASE_NOTES } from "@/model/constants";

const ReleaseNotesModal: FC = () => {
    const t = useTranslations();
    const currentVersion = process.env.NEXT_PUBLIC_VERSION;

    const lastVisitedVersion = useAppStore((state) => state.lastVisitedVersion);
    const hasMigrated = useAppStore((state) => state.hasMigrated);
    const setLastVisitedVersion = useAppStore(
        (state) => state.setLastVisitedVersion,
    );

    const [opened, setOpened] = useState(false);
    const [content, setContent] = useState<string>("");

    const fetchLatestRelease = useCallback(async () => {
        try {
            const response = await fetch("/api/releases/latest");

            if (response.ok) {
                const data = await response.json();
                setContent(data.body || "");
                setOpened(true);
            }
        } catch (error) {
            console.error("Failed to fetch release notes", error);
        }
    }, []);

    useEffect(() => {
        if (!hasMigrated) return;
        if (lastVisitedVersion !== currentVersion) {
            const timeout = setTimeout(() => {
                void fetchLatestRelease();
            }, 0);
            return () => clearTimeout(timeout);
        }
    }, [hasMigrated, lastVisitedVersion, currentVersion, fetchLatestRelease]);

    useEffect(() => {
        const handleOpen = () => {
            void fetchLatestRelease();
        };
        window.addEventListener(PAYLOAD_OPEN_RELEASE_NOTES, handleOpen);
        return () =>
            window.removeEventListener(PAYLOAD_OPEN_RELEASE_NOTES, handleOpen);
    }, [fetchLatestRelease]);

    const handleClose = useCallback(() => {
        setLastVisitedVersion(currentVersion);
        setOpened(false);
    }, [currentVersion, setLastVisitedVersion]);

    return (
        <Modal
            opened={opened}
            onClose={handleClose}
            title={t("label.whats-new")}
            size="lg"
            scrollAreaComponent={ScrollArea.Autosize}
        >
            <TypographyStylesProvider>
                <ReactMarkdown>{content}</ReactMarkdown>
            </TypographyStylesProvider>
            <Button
                fullWidth
                onClick={handleClose}
                mt="xl"
            >
                {t("action.ok")}
            </Button>
        </Modal>
    );
};

export default memo(ReleaseNotesModal);
