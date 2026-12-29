"use client";

import "dayjs/locale/de";
import "dayjs/locale/en";
import { DatesProvider } from "@mantine/dates";
import { FC, ReactNode } from "react";
import { LocaleType } from "@/model";

type DatesLocaleProviderProps = {
    locale: LocaleType;
    children: ReactNode;
};

const DatesLocaleProvider: FC<DatesLocaleProviderProps> = ({
    locale,
    children,
}) => {
    return (
        <DatesProvider
            settings={{
                locale,
                firstDayOfWeek: locale === "de" ? 1 : 0,
            }}
        >
            {children}
        </DatesProvider>
    );
};

export default DatesLocaleProvider;
