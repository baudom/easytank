import { Stack } from "@mantine/core";
import { FC } from "react";
import BrandHeader from "@/components/BrandHeader";
import LocationSearch from "@/components/LocationSerach";
import StationsList from "@/components/StationsList";
import StationFilter from "@/components/StationFilter";
import MobileActions from "@/components/MobileActions";

const Welcome: FC = () => {
    return (
        <>
            <MobileActions />
            <Stack>
                <BrandHeader />
                <LocationSearch />
                <StationFilter />
                <StationsList />
            </Stack>
        </>
    );
};

export default Welcome;
