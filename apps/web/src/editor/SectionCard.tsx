import type { CSSProperties } from 'react';
import { Card, Group, Text, ActionIcon, Tooltip } from '@mantine/core';
import { IconGripVertical, IconPencil, IconTrash } from '@tabler/icons-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export function SectionCard({ id, label, onEdit, onHide }: { id: string; label: string; onEdit: () => void; onHide: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };
  return (
    <Card ref={setNodeRef} style={style} withBorder padding="xs" radius="md" mb="xs">
      <Group justify="space-between" wrap="nowrap">
        <Group gap="xs" wrap="nowrap">
          <ActionIcon variant="subtle" color="gray" {...attributes} {...listeners} style={{ cursor: 'grab' }} aria-label="Drag to reorder">
            <IconGripVertical size={18} />
          </ActionIcon>
          <Text size="sm">{label}</Text>
        </Group>
        <Group gap={4} wrap="nowrap">
          <Tooltip label="Edit"><ActionIcon variant="default" onClick={onEdit} aria-label="Edit section"><IconPencil size={16} /></ActionIcon></Tooltip>
          <Tooltip label="Hide"><ActionIcon variant="light" color="red" onClick={onHide} aria-label="Hide section"><IconTrash size={16} /></ActionIcon></Tooltip>
        </Group>
      </Group>
    </Card>
  );
}
