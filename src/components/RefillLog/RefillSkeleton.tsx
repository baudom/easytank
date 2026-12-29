"use client";

import {
    Box,
    Card,
    Divider,
    Group,
    SimpleGrid,
    Skeleton,
    Stack,
} from "@mantine/core";
import React, { FC } from "react";

export const RefillSkeleton: FC = () => {
    return (
        <Stack gap="md">
            {[1, 2, 3].map((i) => (
                <React.Fragment key={i}>
                    <Card
                        withBorder
                        radius="md"
                        p="md"
                    >
                        <Group
                            justify="space-between"
                            mb="sm"
                        >
                            <Stack gap={4}>
                                <Skeleton
                                    h={12}
                                    w={80}
                                />
                                <Skeleton
                                    h={24}
                                    w={120}
                                />
                            </Stack>
                            <Group gap="xs">
                                <Skeleton
                                    h={30}
                                    w={30}
                                    radius="md"
                                />
                                <Skeleton
                                    h={30}
                                    w={30}
                                    radius="md"
                                />
                            </Group>
                        </Group>
                        <Divider
                            variant="dashed"
                            my="sm"
                        />
                        <SimpleGrid cols={3}>
                            <Stack gap={4}>
                                <Skeleton
                                    h={10}
                                    w={40}
                                />
                                <Skeleton
                                    h={16}
                                    w={60}
                                />
                            </Stack>
                            <Stack gap={4}>
                                <Skeleton
                                    h={10}
                                    w={40}
                                />
                                <Skeleton
                                    h={16}
                                    w={60}
                                />
                            </Stack>
                            <Stack gap={4}>
                                <Skeleton
                                    h={10}
                                    w={40}
                                />
                                <Skeleton
                                    h={16}
                                    w={60}
                                />
                            </Stack>
                        </SimpleGrid>
                    </Card>
                    {i < 3 && (
                        <Box
                            py="md"
                            style={{ marginLeft: "28px" }}
                        >
                            <Skeleton
                                h={20}
                                w={200}
                            />
                        </Box>
                    )}
                </React.Fragment>
            ))}
        </Stack>
    );
};
