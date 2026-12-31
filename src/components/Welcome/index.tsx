import { Stack } from "@mantine/core";
import { FC } from "react";
import { connection } from "next/server";
import BrandHeader from "@/components/BrandHeader";
import LocationSearch from "@/components/LocationSerach";
import StationsList from "@/components/StationsList";
import StationFilter from "@/components/StationFilter";
import MobileActions from "@/components/MobileActions";

const Welcome: FC = async () => {
    await connection();
    const rydLink = process.env.RYD_LINK;

    return (
        <>
            <MobileActions />
            <Stack>
                <BrandHeader />
                <LocationSearch />
                <StationFilter />
                <StationsList rydLink={rydLink} />
            </Stack>
        </>
    );
};

export default Welcome;
