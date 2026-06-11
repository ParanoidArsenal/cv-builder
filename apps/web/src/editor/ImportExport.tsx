import { useRef } from 'react';
import { Menu, Button } from '@mantine/core';
import { useNavigate } from 'react-router-dom';
import { toExportJson, importAny, type CvData } from '@cv/types';
import { api } from '../api';

export function ImportExport({ data, title }: { data: CvData; title: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const doExport = () => {
    const blob = new Blob([toExportJson(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(data.profile.name || 'cv').replace(/\s+/g, '_')}.cv.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = importAny(file.name, await file.text());
      const created = await api.create({ title: `${title} (imported)`, language: 'en', data: imported });
      navigate(`/edit/${created.id}`);
    } catch (err) {
      alert(`Import failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <>
      <input ref={fileRef} type="file" accept=".json,.yaml,.yml" style={{ display: 'none' }} onChange={onFile} />
      <Menu position="bottom-end">
        <Menu.Target>
          <Button size="sm" variant="default">Import / Export</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item onClick={doExport}>Export JSON</Menu.Item>
          <Menu.Item onClick={() => fileRef.current?.click()}>Import (JSON / rendercv YAML / JSON Resume)…</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </>
  );
}
