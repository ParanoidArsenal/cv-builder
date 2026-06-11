import { Card, Group, Avatar, Button } from '@mantine/core';
import { IconCamera } from '@tabler/icons-react';

export function PhotoCard({ photoUrl, onChange }: { photoUrl: string | null; onChange: () => void }) {
  return (
    <Card withBorder padding="xs" radius="md" mb="xs">
      <Group justify="space-between" wrap="nowrap">
        <Group gap="xs" wrap="nowrap">
          <Avatar src={photoUrl ?? undefined} radius="xl" size="md" />
          <Button variant="subtle" size="sm" leftSection={<IconCamera size={16} />} onClick={onChange}>Change photo</Button>
        </Group>
      </Group>
    </Card>
  );
}
