import { ACTION_RELEASE_NOTES } from "@/model/constants";

export type LinkType = {
    link: string;
    label: string;
    labelKey?: string;
    action?: string;
};

export const getFooterLinks = (): LinkType[] => {
    const links: LinkType[] = [
        {
            link: process.env.NEXT_PUBLIC_REPOSITORY_URL,
            label: `${process.env.NEXT_PUBLIC_NAME} made with ❤️ by ${process.env.NEXT_PUBLIC_AUTHOR}`,
        },
        {
            link: "#",
            label: `Release v${process.env.NEXT_PUBLIC_VERSION}`,
            action: ACTION_RELEASE_NOTES,
        },
        {
            link: "https://www.tankerkoenig.de",
            label: "Stations by Tankerkoenig",
        },
        {
            link: "https://openstreetmap.org/copyright",
            label: "Locations by OpenStreetMap",
        },
    ];

    if (process.env.STATUS_URL) {
        links.push({
            link: process.env.STATUS_URL,
            label: "Status",
        });
    }

    if (process.env.CONTACT_MAIL) {
        links.push({
            link: `mailto:${process.env.CONTACT_MAIL}`,
            label: "Kontakt",
            labelKey: "label.contact",
        });
    }

    return links;
};
