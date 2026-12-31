import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/notifications/styles.css";
import "../globals.css";
import { Nunito as Font } from "next/font/google";
import { ColorSchemeScript, MantineProvider } from "@mantine/core";
import { FC, ReactNode } from "react";
import { Notifications } from "@mantine/notifications";
import Footer from "@/components/Footer";
import ReleaseNotesModal from "@/components/ReleaseNotesModal";
import CarConfiguration from "@/components/CarConfiguration";
import { ZustandMigration } from "@/components/ZustandMigration";
import { StationFetcher } from "@/components/StationFetcher";
import DatesLocaleProvider from "@/components/DatesLocaleProvider";
import { theme } from "@/theme";
import { notFound } from "next/navigation";
import { DEFAULT_LOCALE, NOTIFICATION_TIMEOUT } from "@/model/constants";
import { LocaleType, localeTypes } from "@/model";
import { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    await connection();
    const { locale = DEFAULT_LOCALE } = await params;
    const t = await getTranslations({ locale, namespace: "metadata" });
    const googleVerificationId = process.env.GOOGLE_VERIFICATION_ID;

    return {
        metadataBase: new URL(process.env.NEXT_PUBLIC_HOMEPAGE),
        alternates: {
            canonical: `/${locale}`,
            languages: {
                de: "/de",
                en: "/en",
            },
        },
        title: `${process.env.NEXT_PUBLIC_NAME} | ${process.env.NEXT_PUBLIC_AUTHOR}`,
        description: t("description"),
        authors: [
            {
                name: process.env.NEXT_PUBLIC_AUTHOR,
                url: process.env.NEXT_PUBLIC_AUTHOR_URL,
            },
        ],
        openGraph: {
            locale: locale === "de" ? "de_DE" : "en_US",
            type: "website",
            images: ["/icon-512-maskable.png"],
        },
        keywords: [
            "easytank",
            "baudom",
            "Tankstellensuche",
            "Tankstellen",
            "Tankerkoenig",
        ],
        robots: {
            index: true,
            follow: true,
        },
        icons: {
            icon: "/favicon.ico",
            apple: "/apple-touch-icon.png",
        },
        ...(googleVerificationId
            ? { verification: { google: googleVerificationId } }
            : {}),
    };
}

export const viewport: Viewport = {
    themeColor: "#1864AB",
};

const font = Font({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-default",
});

type Props = {
    children: ReactNode;
    params: Promise<{ locale?: string }>;
};

const Layout: FC<Props> = async ({ children, params }) => {
    await connection();
    const { locale = DEFAULT_LOCALE } = await params;
    if (!localeTypes.includes(locale as LocaleType)) {
        notFound();
    }

    const messages = await getMessages({ locale });
    const trackingApiHost = process.env.TRACKING_API_HOST;
    const trackingApiKey = process.env.TRACKING_API_KEY;

    return (
        <html
            lang={locale}
            className={font.variable}
            suppressHydrationWarning
        >
            <head>
                <ColorSchemeScript defaultColorScheme="dark" />
                {trackingApiHost && trackingApiKey ? (
                    <script
                        defer
                        src={trackingApiHost}
                        data-website-id={trackingApiKey}
                        data-auto-track="false"
                    />
                ) : null}
            </head>
            <body style={{ minHeight: "100vh" }}>
                <NextIntlClientProvider
                    locale={locale}
                    messages={messages}
                >
                    <MantineProvider
                        theme={theme}
                        defaultColorScheme="dark"
                    >
                        <DatesLocaleProvider locale={locale as LocaleType}>
                            <Notifications
                                position="top-right"
                                autoClose={NOTIFICATION_TIMEOUT}
                                limit={2}
                                transitionDuration={500}
                            />
                            <ZustandMigration />
                            <StationFetcher />
                            <ReleaseNotesModal />
                            <CarConfiguration />
                            {children}
                            <Footer locale={locale as LocaleType} />
                        </DatesLocaleProvider>
                    </MantineProvider>
                </NextIntlClientProvider>
            </body>
        </html>
    );
};

export default Layout;
