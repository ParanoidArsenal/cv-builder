import { Box, Stack, Select, NumberInput, Slider, Text, Divider } from '@mantine/core';
import { resolveDesign, FONT_GROUPS, customKey, type CvData, type Design } from '@cv/types';

const fontData = Object.entries(FONT_GROUPS).map(([group, items]) => ({ group, items }));

export function DesignPanel({ data, onChange }: { data: CvData; onChange: (p: Partial<CvData>) => void }) {
  const d = resolveDesign(data);
  const set = (patch: Partial<Design>) => onChange({ design: { ...d, ...patch } });
  const setOverride = (key: string, ov: { font?: string; fontSize?: number }) =>
    set({ overrides: { ...d.overrides, [key]: { ...d.overrides[key], ...ov } } });

  const overrideSections = [
    { key: 'summary', label: 'Summary' },
    { key: 'experience', label: 'Experience' },
    { key: 'education', label: 'Education' },
    { key: 'skills', label: 'Skills' },
    { key: 'languages', label: 'Languages' },
    ...(data.customSections ?? []).map((section) => ({ key: customKey(section.id), label: section.title })),
  ];

  return (
    <Box p="md">
      <Text fw={800} size="lg" mb="md">Design</Text>
      <Stack gap="md">
        <Select label="Heading font" data={fontData} value={d.headingFont} allowDeselect={false} onChange={(v) => v && set({ headingFont: v })} />
        <Select label="Body font" data={fontData} value={d.bodyFont} allowDeselect={false} onChange={(v) => v && set({ bodyFont: v })} />
        <NumberInput label="Font size (pt)" min={7} max={16} step={0.5} value={d.fontSize} onChange={(v) => set({ fontSize: typeof v === 'number' ? v : d.fontSize })} />
        <div><Text size="sm">Line spacing: {d.lineHeight.toFixed(2)}</Text><Slider min={1} max={2} step={0.05} value={d.lineHeight} onChange={(v) => set({ lineHeight: v })} /></div>
        <div><Text size="sm">Space between entries: {d.entryGap}px</Text><Slider min={0} max={48} step={1} value={d.entryGap} onChange={(v) => set({ entryGap: v })} /></div>
        <div><Text size="sm">Section spacing: {d.sectionGap}px</Text><Slider min={0} max={48} step={1} value={d.sectionGap} onChange={(v) => set({ sectionGap: v })} /></div>
        <div><Text size="sm">Page margin: {d.pageMargin}mm</Text><Slider min={0} max={25} step={1} value={d.pageMargin} onChange={(v) => set({ pageMargin: v })} /></div>
        <Divider label="Per-section font overrides" labelPosition="center" />
        {overrideSections.map(({ key, label }) => {
          const ov = d.overrides[key] ?? {};
          return (
            <div key={key}>
              <Text size="sm" fw={600} mb={4}>{label}</Text>
              <Stack gap="xs">
                <Select placeholder="Inherit body font" data={fontData} value={ov.font ?? null} clearable onChange={(v) => setOverride(key, { font: v ?? undefined })} />
                <NumberInput placeholder="Inherit size" min={6} max={20} step={0.5} value={ov.fontSize ?? ''} onChange={(v) => setOverride(key, { fontSize: typeof v === 'number' ? v : undefined })} />
              </Stack>
            </div>
          );
        })}
      </Stack>
    </Box>
  );
}
