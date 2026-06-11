import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Tabs, TextInput, Select, Button, Modal } from '@mantine/core';
import { resolveLayout, createCustomSection, customKey, parseCustomId, type CvData, type Language, type Layout } from '@cv/types';
import { api } from '../api';
import { CvRenderer } from '../template/CvRenderer';
import { SectionsManager } from '../editor/SectionsManager';
import { SectionDrawer } from '../editor/SectionDrawer';
import { DesignPanel } from '../editor/DesignPanel';
import { TemplatePanel } from '../editor/TemplatePanel';
import { PhotoField } from '../editor/PhotoField';
import { ImportExport } from '../editor/ImportExport';
import '../editor/editor.css';

export function EditPage() {
  const { id } = useParams();
  const { data: cv, isError } = useQuery({ queryKey: ['cv', id], queryFn: () => api.get(id!) });
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState<Language>('en');
  const [data, setData] = useState<CvData | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const [drawerKey, setDrawerKey] = useState<string | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const loadedFor = useRef<string>();
  const first = useRef(true);

  useEffect(() => {
    if (cv && loadedFor.current !== cv.id) {
      setTitle(cv.title); setLanguage(cv.language); setData(cv.data); setPhotoUrl(cv.photoPath);
      loadedFor.current = cv.id; first.current = true;
    }
  }, [cv]);

  useEffect(() => {
    if (!data || !id) return;
    if (first.current) { first.current = false; return; }
    setSaved(false);
    const t = setTimeout(() => { api.update(id, { title, language, data }).then(() => setSaved(true)); }, 600);
    return () => clearTimeout(t);
  }, [title, language, data, id]);

  if (isError) return <div className="loading">Failed to load this CV. <a href="/">Back to all CVs</a></div>;
  if (!cv || !data) return <div className="loading">Loading…</div>;

  const patch = (p: Partial<CvData>) => setData((d) => ({ ...d!, ...p }));

  const addSection = (preset?: string) => {
    const sectionId = crypto.randomUUID();
    const section = createCustomSection({ preset, id: sectionId });
    setData((d) => {
      const layout = resolveLayout(d!);
      return {
        ...d!,
        customSections: [...(d!.customSections ?? []), section],
        layout: { ...layout, main: [...layout.main, customKey(sectionId)] },
      };
    });
    setDrawerKey(customKey(sectionId));
  };

  const deleteSection = (key: string) => {
    const cid = parseCustomId(key);
    if (!cid) return;
    setData((d) => {
      const layout = resolveLayout(d!);
      return {
        ...d!,
        customSections: (d!.customSections ?? []).filter((s) => s.id !== cid),
        layout: {
          main: layout.main.filter((k) => k !== key),
          side: layout.side.filter((k) => k !== key),
          hidden: layout.hidden.filter((k) => k !== key),
        },
      };
    });
    setDrawerKey((current) => (current === key ? null : current));
  };

  return (
    <div className="editor">
      <div className="topbar">
        <a href="/">← All CVs</a>
        <TextInput className="title-input" value={title} onChange={(e) => setTitle(e.currentTarget.value)} size="sm" />
        <Select size="sm" w={90} allowDeselect={false} data={[{ value: 'en', label: 'EN' }, { value: 'ru', label: 'RU' }]} value={language} onChange={(v) => v && setLanguage(v as Language)} />
        <span className="save">{saved ? 'Saved ✓' : 'Saving…'}</span>
        <ImportExport data={data} title={title} />
        <Button size="sm" variant="white" color="dark" onClick={() => window.open(api.pdfUrl(id!), '_blank')}>Export PDF</Button>
      </div>
      <div className="cols">
        <div className="form" style={{ padding: 0 }}>
          <Tabs defaultValue="sections" keepMounted={false}>
            <Tabs.List>
              <Tabs.Tab value="sections">Sections</Tabs.Tab>
              <Tabs.Tab value="template">Template</Tabs.Tab>
              <Tabs.Tab value="design">Design</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="sections">
              <SectionsManager
                data={data}
                language={language}
                photoUrl={photoUrl}
                onLayoutChange={(l: Layout) => patch({ layout: l })}
                onEditSection={(k) => setDrawerKey(k)}
                onChangePhoto={() => setPhotoOpen(true)}
                onAddSection={addSection}
                onDeleteSection={deleteSection}
              />
            </Tabs.Panel>
            <Tabs.Panel value="template">
              <TemplatePanel data={data} language={language} photoUrl={photoUrl} onChange={patch} />
            </Tabs.Panel>
            <Tabs.Panel value="design">
              <DesignPanel data={data} onChange={patch} />
            </Tabs.Panel>
          </Tabs>
        </div>
        <div className="preview"><div className="preview-scale"><CvRenderer data={data} language={language} photoUrl={photoUrl} /></div></div>
      </div>

      <SectionDrawer sectionKey={drawerKey} data={data} onChange={patch} onClose={() => setDrawerKey(null)} />

      <Modal opened={photoOpen} onClose={() => setPhotoOpen(false)} title="Change photo" size="lg">
        <PhotoField cvId={id!} photoUrl={photoUrl} onUploaded={(p) => { setPhotoUrl(p); setPhotoOpen(false); }} />
      </Modal>
    </div>
  );
}
