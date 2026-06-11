import { Stack, TextInput } from '@mantine/core';
import type { CustomSection } from '@cv/types';
import { StringList } from './StringList';
import { Entries } from './Entries';

export function CustomSectionEditor({ section, onChange }: {
  section: CustomSection; onChange: (patch: Partial<CustomSection>) => void;
}) {
  return (
    <Stack gap="sm">
      <TextInput label="Section title" value={section.title} onChange={(e) => onChange({ title: e.currentTarget.value })} />
      {section.shape === 'entries' && <Entries label="Entries" items={section.entries} onChange={(v) => onChange({ entries: v })} />}
      {section.shape === 'list' && <StringList label="Items" items={section.list} onChange={(v) => onChange({ list: v })} />}
      {section.shape === 'text' && <StringList label="Paragraphs" items={section.text} onChange={(v) => onChange({ text: v })} multiline />}
    </Stack>
  );
}
