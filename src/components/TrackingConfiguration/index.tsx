"use client";

import { FC, memo, useCallback, useEffect, useRef } from "react";
import { useDisclosure } from "@mantine/hooks";
import useTracking from "@/hooks/useTracking";
import { useAppStore } from "@/store/useAppStore";
import { useTranslations } from "next-intl";
import { Anchor, Button, Group, Modal, Text } from "@mantine/core";

const TrackingConfiguration: FC = () => {
    const t = useTranslations();
    const { trackEvent, allowTracking, setAllowTracking } = useTracking();
    const hasMigrated = useAppStore((state) => state.hasMigrated);
    const [showModal, { open, close }] = useDisclosure(false);
    const hasTrackedPageView = useRef(false);

    useEffect(() => {
        if (!hasMigrated) return;

        if (typeof allowTracking !== "boolean") {
            open();
        } else if (allowTracking && !hasTrackedPageView.current) {
            hasTrackedPageView.current = true;
            trackEvent();
        }
    }, [hasMigrated, allowTracking, open, trackEvent]);

    const changeTrackingAgreement = useCallback(
        (allowed: boolean) => {
            close();
            setAllowTracking(allowed);

            if (!allowed) return;
            location.reload();
        },
        [close, setAllowTracking],
    );

    return (
        <>
            <Modal
                title={t("label.manage-tracking")}
                opened={showModal}
                onClose={close}
            >
                <Text
                    size="sm"
                    component="span"
                >
                    {t.rich("text.tracking-note", {
                        b: (chunks) => <b>{chunks}</b>,
                        br: () => <br />,
                        ul: (chunks) => <ul>{chunks}</ul>,
                        li: (chunks) => <li>{chunks}</li>,
                    })}
                </Text>
                <Group grow>
                    <Button
                        variant="subtle"
                        onClick={() => changeTrackingAgreement(false)}
                    >
                        {t("label.disallow")}
                    </Button>
                    <Button
                        variant="gradient"
                        onClick={() => changeTrackingAgreement(true)}
                    >
                        {t("label.allow")}
                    </Button>
                </Group>
            </Modal>
            <Anchor<"a">
                c="dimmed"
                size="xs"
                onClick={open}
            >
                {t("label.manage-tracking")}
            </Anchor>
        </>
    );
};

export default memo(TrackingConfiguration);
