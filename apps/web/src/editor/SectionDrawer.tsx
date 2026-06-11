import { Drawer, Stack, TextInput } from '@mantine/core';
import { parseCustomId, type CvData, type CustomSection } from '@cv/types';
import { StringList } from './StringList';
import { Entries } from './Entries';
import { Languages } from './Languages';
import { CustomSectionEditor } from './CustomSectionEditor';
import './editor.css';

const TITLES: Record<string, string> = {
  contact: 'Profile & Contact', summary: 'Summary', skills: 'Skills',
  languages: 'Languages', experience: 'Experience', education: 'Education',
};

export function SectionDrawer({ sectionKey, data, onChange, onClose }: {
  sectionKey: string | null;
  data: CvData;
  onChange: (partial: Partial<CvData>) => void;
  onClose: () => void;
}) {
  const open = !!sectionKey && sectionKey !== 'photo';
  const p = data.profile;
  const setP = (k: keyof CvData['profile'], v: string) => onChange({ profile: { ...p, [k]: v } });
  const customId = sectionKey ? parseCustomId(sectionKey) : null;
  const customSection = customId ? (data.customSections ?? []).find((s) => s.id === customId) ?? null : null;
  const setCustom = (patch: Partial<CustomSection>) =>
    onChange({ customSections: (data.customSections ?? []).map((s) => (s.id === customId ? { ...s, ...patch } : s)) });
  const headerTitle = customSection ? customSection.title : sectionKey ? (TITLES[sectionKey] ?? sectionKey) : '';
  return (
    <Drawer opened={open} onClose={onClose} position="left" size="lg" title={headerTitle} padding="md">
      {sectionKey === 'contact' && (
        <Stack gap="sm">
          <TextInput label="Name" value={p.name} onChange={(e) => setP('name', e.currentTarget.value)} />
          <TextInput label="Headline" value={p.headline} onChange={(e) => setP('headline', e.currentTarget.value)} />
          <TextInput label="Location" value={p.location} onChange={(e) => setP('location', e.currentTarget.value)} />
          <TextInput label="Phone" value={p.phone} onChange={(e) => setP('phone', e.currentTarget.value)} />
          <TextInput label="Email" value={p.email} onChange={(e) => setP('email', e.currentTarget.value)} />
          <TextInput label="GitHub username" value={p.github} onChange={(e) => setP('github', e.currentTarget.value)} />
          <TextInput label="Telegram" value={p.telegram} onChange={(e) => setP('telegram', e.currentTarget.value)} />
        </Stack>
      )}
      {sectionKey === 'summary' && <StringList label="Summary paragraphs" items={data.summary} onChange={(s) => onChange({ summary: s })} multiline />}
      {sectionKey === 'skills' && <StringList label="Skills" items={data.skills} onChange={(s) => onChange({ skills: s })} />}
      {sectionKey === 'languages' && <Languages items={data.languages} onChange={(l) => onChange({ languages: l })} />}
      {sectionKey === 'experience' && <Entries label="Experience" items={data.experience} onChange={(x) => onChange({ experience: x })} />}
      {sectionKey === 'education' && <Entries label="Education" items={data.education} onChange={(x) => onChange({ education: x })} />}
      {customSection && <CustomSectionEditor section={customSection} onChange={setCustom} />}
    </Drawer>
  );
}
