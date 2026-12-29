import { Anchor, Box, Text, Title } from "@mantine/core";
import Link from "next/link";
import { FC } from "react";

type BrandHeaderProps = {
    homeHref?: string;
};

const BrandHeader: FC<BrandHeaderProps> = ({ homeHref }) => {
    const titleContent = (
        <Text
            inherit
            component="span"
            variant="gradient"
        >
            {process.env.NEXT_PUBLIC_NAME}
        </Text>
    );

    return (
        <Box ta="center">
            <Title>
                {homeHref ? (
                    <Anchor
                        component={Link}
                        href={homeHref}
                        underline="never"
                        inherit
                    >
                        {titleContent}
                    </Anchor>
                ) : (
                    titleContent
                )}
            </Title>
            <Anchor<"a">
                c="dimmed"
                href={process.env.NEXT_PUBLIC_AUTHOR_URL}
                target="_blank"
                size="xs"
            >
                by {process.env.NEXT_PUBLIC_AUTHOR}
            </Anchor>
        </Box>
    );
};

export default BrandHeader;
