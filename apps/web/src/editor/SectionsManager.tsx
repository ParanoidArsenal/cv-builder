import { Box, Text, Card, Group, ActionIcon, Avatar, Button, Collapse, Tooltip, Menu } from '@mantine/core';
import { IconGripVertical, IconCamera, IconEye, IconChevronDown, IconChevronRight, IconPlus, IconTrash } from '@tabler/icons-react';
import { useState } from 'react';
import { DndContext, closestCorners, PointerSensor, KeyboardSensor, useSensor, useSensors, useDroppable, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { resolveLayout, DEFAULT_LAYOUT, PRESETS, isCustomKey, parseCustomId, type CvData, type Language, type Layout } from '@cv/types';
import { reorder, moveBetween, hide, show } from './layout-helpers';
import { SectionCard } from './SectionCard';

const LABELS: Record<Language, Record<string, string>> = {
  en: { photo:'Photo', contact:'Contact', summary:'Summary', experience:'Experience', education:'Education', skills:'Skills', languages:'Languages' },
  ru: { photo:'Фото', contact:'Контакты', summary:'О себе', experience:'Опыт работы', education:'Образование', skills:'Навыки', languages:'Языки' },
};

function labelFor(data: CvData, language: Language, key: string): string {
  if (isCustomKey(key)) {
    const cid = parseCustomId(key);
    return (data.customSections ?? []).find((section) => section.id === cid)?.title ?? key;
  }
  return LABELS[language][key] ?? key;
}

function regionOf(layout: Layout, key: string): 'main' | 'side' | 'hidden' {
  if (layout.main.includes(key)) return 'main';
  if (layout.side.includes(key)) return 'side';
  return 'hidden';
}

function SortablePhotoCard({ photoUrl, onChange }: { photoUrl: string | null; onChange: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: 'photo' });
  return (
    <Card ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }} withBorder padding="xs" radius="md" mb="xs">
      <Group gap="xs" wrap="nowrap">
        <ActionIcon variant="subtle" color="gray" {...attributes} {...listeners} style={{ cursor: 'grab' }} aria-label="Drag"><IconGripVertical size={18} /></ActionIcon>
        <Avatar src={photoUrl ?? undefined} radius="xl" size="md" />
        <Button variant="subtle" size="sm" leftSection={<IconCamera size={16} />} onClick={onChange}>Change photo</Button>
      </Group>
    </Card>
  );
}

function Region({ id, label, items, data, language, photoUrl, onEdit, onHide, onDelete, onChangePhoto }: {
  id: 'main' | 'side'; label: string; items: string[]; data: CvData; language: Language; photoUrl: string | null;
  onEdit: (k: string) => void; onHide: (k: string) => void; onDelete: (k: string) => void; onChangePhoto: () => void;
}) {
  const { setNodeRef } = useDroppable({ id });
  return (
    <Box mb="md">
      <Text fw={700} size="sm" c="dimmed" mb="xs">{label}</Text>
      <Box ref={setNodeRef} style={{ minHeight: 12 }}>
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          {items.map((key) =>
            key === 'photo'
              ? <SortablePhotoCard key={key} photoUrl={photoUrl} onChange={onChangePhoto} />
              : <SectionCard key={key} id={key} label={labelFor(data, language, key)} onEdit={() => onEdit(key)} onHide={() => onHide(key)} onDelete={isCustomKey(key) ? () => onDelete(key) : undefined} />
          )}
        </SortableContext>
      </Box>
    </Box>
  );
}

export function SectionsManager({ data, language, photoUrl, onLayoutChange, onEditSection, onChangePhoto, onAddSection, onDeleteSection }: {
  data: CvData; language: Language; photoUrl: string | null;
  onLayoutChange: (l: Layout) => void; onEditSection: (k: string) => void; onChangePhoto: () => void;
  onAddSection: (preset?: string) => void; onDeleteSection: (k: string) => void;
}) {
  const layout = resolveLayout(data);
  const [showHidden, setShowHidden] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(e: DragEndEvent) {
    const activeId = String(e.active.id);
    if (!e.over) return;
    const overId = String(e.over.id);
    if (activeId === overId) return;
    const from = regionOf(layout, activeId);
    if (from === 'hidden') return;
    let destRegion: 'main' | 'side';
    let destIndex: number;
    if (overId === 'main' || overId === 'side') { destRegion = overId; destIndex = layout[destRegion].length; }
    else { const r = regionOf(layout, overId); if (r === 'hidden') return; destRegion = r; destIndex = layout[destRegion].indexOf(overId); }
    if (from === destRegion) onLayoutChange(reorder(layout, from, layout[from].indexOf(activeId), destIndex));
    else onLayoutChange(moveBetween(layout, activeId, destRegion, destIndex));
  }

  const restore = (key: string) => onLayoutChange(show(layout, key, isCustomKey(key) || DEFAULT_LAYOUT.main.includes(key) ? 'main' : 'side'));

  return (
    <Box p="md">
      <Text fw={800} size="lg" mb="md">CV sections</Text>
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
        <Region id="main" label="Main column" items={layout.main} data={data} language={language} photoUrl={photoUrl} onEdit={onEditSection} onHide={(k) => onLayoutChange(hide(layout, k))} onDelete={onDeleteSection} onChangePhoto={onChangePhoto} />
        <Region id="side" label="Sidebar" items={layout.side} data={data} language={language} photoUrl={photoUrl} onEdit={onEditSection} onHide={(k) => onLayoutChange(hide(layout, k))} onDelete={onDeleteSection} onChangePhoto={onChangePhoto} />
      </DndContext>

      <Menu position="bottom-start">
        <Menu.Target>
          <Button size="sm" variant="light" leftSection={<IconPlus size={16} />} mt="xs">Add section</Button>
        </Menu.Target>
        <Menu.Dropdown>
          {Object.entries(PRESETS).map(([key, meta]) => (
            <Menu.Item key={key} onClick={() => onAddSection(key)}>{meta.defaultTitle}</Menu.Item>
          ))}
          <Menu.Divider />
          <Menu.Item onClick={() => onAddSection(undefined)}>Blank custom section…</Menu.Item>
        </Menu.Dropdown>
      </Menu>

      {layout.hidden.length > 0 && (
        <Box mt="sm">
          <Button variant="subtle" size="xs" leftSection={showHidden ? <IconChevronDown size={14} /> : <IconChevronRight size={14} />} onClick={() => setShowHidden((v) => !v)}>
            Hidden ({layout.hidden.length})
          </Button>
          <Collapse in={showHidden}>
            {layout.hidden.map((key) => (
              <Card key={key} withBorder padding="xs" radius="md" mb="xs">
                <Group justify="space-between" wrap="nowrap">
                  <Text size="sm" c="dimmed">{labelFor(data, language, key)}</Text>
                  <Group gap={4} wrap="nowrap">
                    <Tooltip label="Show"><ActionIcon variant="light" onClick={() => restore(key)} aria-label="Show section"><IconEye size={16} /></ActionIcon></Tooltip>
                    {isCustomKey(key) && (
                      <Tooltip label="Delete"><ActionIcon variant="light" color="red" onClick={() => onDeleteSection(key)} aria-label="Delete section"><IconTrash size={16} /></ActionIcon></Tooltip>
                    )}
                  </Group>
                </Group>
              </Card>
            ))}
          </Collapse>
        </Box>
      )}
    </Box>
  );
}
