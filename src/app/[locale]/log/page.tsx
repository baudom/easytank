import { Container, Stack } from "@mantine/core";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FC } from "react";
import BrandHeader from "@/components/BrandHeader";
import { RefillLogView } from "@/components/RefillLog";
import { LocaleType } from "@/model";
import { DEFAULT_LOCALE } from "@/model/constants";

type RefillLogPageProps = {
    params: Promise<{ locale?: string }>;
};

export async function generateMetadata({
    params,
}: RefillLogPageProps): Promise<Metadata> {
    const { locale = DEFAULT_LOCALE } = await params;
    const t = await getTranslations({ locale });

    return {
        title: `${t("label.refill-log")} | ${process.env.NEXT_PUBLIC_NAME}`,
        alternates: {
            canonical: `/${locale}/log`,
            languages: {
                de: "/de/log",
                en: "/en/log",
            },
        },
    };
}

const RefillLogPage: FC<RefillLogPageProps> = async ({ params }) => {
    const { locale = DEFAULT_LOCALE } = await params;

    return (
        <Container
            size="lg"
            pt="xl"
            pb="xl"
            style={{ flex: 1, width: "100%" }}
        >
            <Stack gap="lg">
                <BrandHeader homeHref={`/${locale}`} />
                <RefillLogView locale={locale as LocaleType} />
            </Stack>
        </Container>
    );
};

export default RefillLogPage;
