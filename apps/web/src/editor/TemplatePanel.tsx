import { SimpleGrid, Card, Text, Box } from '@mantine/core';
import { TEMPLATES, resolveTemplate, type CvData, type Language } from '@cv/types';
import { CvRenderer } from '../template/CvRenderer';

const NAMES: Record<string, string> = {
  classic: 'Classic', slate: 'Slate', modern: 'Modern',
  onyx: 'Onyx', sage: 'Sage', compact: 'Compact',
  banner: 'Banner', twocol: 'Two columns', times: 'Times',
};

export function TemplatePanel({ data, language, photoUrl, onChange }: {
  data: CvData; language: Language; photoUrl: string | null; onChange: (p: Partial<CvData>) => void;
}) {
  const active = resolveTemplate(data);
  return (
    <Box p="md">
      <Text fw={800} size="lg" mb="md">Template</Text>
      <SimpleGrid cols={2} spacing="md">
        {TEMPLATES.map((id) => (
          <Card
            key={id}
            withBorder
            padding="xs"
            radius="md"
            onClick={() => onChange({ template: id })}
            style={{ cursor: 'pointer', outline: active === id ? '2px solid var(--mantine-color-blue-6)' : '2px solid transparent' }}
          >
            <Box style={{ height: 230, overflow: 'hidden', borderRadius: 6, background: '#fff', border: '1px solid #eee' }}>
              <Box style={{ transform: 'scale(0.245)', transformOrigin: 'top left', width: 794, height: 1123, pointerEvents: 'none' }}>
                <CvRenderer data={{ ...data, template: id } as CvData} language={language} photoUrl={photoUrl} />
              </Box>
            </Box>
            <Text ta="center" mt="xs" fw={active === id ? 700 : 400}>{NAMES[id] ?? id}</Text>
          </Card>
        ))}
      </SimpleGrid>
    </Box>
  );
}
