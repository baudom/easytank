import { Group } from "@mantine/core";
import classes from "./index.module.css";
import { FC } from "react";
import { connection } from "next/server";
import { getFooterLinks } from "./links";
import Link from "./Link";
import InstallPWAButton from "@/components/InstallPWAButton";
import { getTranslations } from "next-intl/server";
import TrackingConfiguration from "@/components/TrackingConfiguration";
import { LocaleType } from "@/model";
import AppSettings from "@/components/AppSettings";

const Footer: FC<{ locale: LocaleType }> = async ({ locale }) => {
    await connection();
    const t = await getTranslations({ locale });
    const links = getFooterLinks();

    return (
        <footer className={classes.footer}>
            <Group className={classes.links}>
                {links.map((l) => {
                    const label = l.labelKey ? t(l.labelKey) : l.label;
                    return (
                        <Link
                            key={label}
                            {...l}
                            label={label}
                        />
                    );
                })}
                <TrackingConfiguration />
                <InstallPWAButton />
            </Group>
            <AppSettings />
        </footer>
    );
};

export default Footer;
