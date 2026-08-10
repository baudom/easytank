"use client";

import { FC, memo, useCallback, useEffect, useState } from "react";
import { useDisclosure } from "@mantine/hooks";
import { useTrackingStore } from "@/store/useTrackingStore";
import { useTranslations } from "next-intl";
import { Anchor, Button, Group, Modal, Text } from "@mantine/core";
import { LS_ALLOW_TRACKING_OLD } from "@/model/constants";

const TrackingConfiguration: FC = () => {
    const t = useTranslations();
    const allowTracking = useTrackingStore((state) => state.allowTracking);
    const setAllowTracking = useTrackingStore(
        (state) => state.setAllowTracking,
    );
    const [showModal, { open, close }] = useDisclosure(false);
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        const handle = requestAnimationFrame(() => setHydrated(true));
        localStorage.removeItem(LS_ALLOW_TRACKING_OLD); // TODO remove in upcoming changes
        return () => cancelAnimationFrame(handle);
    }, []);

    useEffect(() => {
        if (hydrated && typeof allowTracking !== "boolean") {
            open();
        }
    }, [hydrated, allowTracking, open]);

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
