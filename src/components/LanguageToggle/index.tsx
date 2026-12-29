"use client";

import { FC, memo, useCallback, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { ActionIcon } from "@mantine/core";
import { DEFAULT_LOCALE } from "@/model/constants";
import { LocaleType } from "@/model";
import useTracking from "@/hooks/useTracking";

const LanguageToggle: FC = () => {
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();
    const { trackLanguageSelect } = useTracking();
    const [isPending, startTransition] = useTransition();

    const toggleLanguage = useCallback(() => {
        const nextLocale: LocaleType =
            locale === DEFAULT_LOCALE ? "en" : (DEFAULT_LOCALE as LocaleType);

        void trackLanguageSelect(nextLocale);
        startTransition(() => {
            const segments = pathname.split("/");
            segments[1] = nextLocale;
            router.replace(segments.join("/"));
        });
    }, [locale, pathname, router, trackLanguageSelect]);

    return (
        <ActionIcon
            onClick={toggleLanguage}
            loading={isPending}
            variant="subtle"
            size="md"
        >
            {locale === "de" ? "🇩🇪" : "🇺🇸"}
        </ActionIcon>
    );
};

export default memo(LanguageToggle);
