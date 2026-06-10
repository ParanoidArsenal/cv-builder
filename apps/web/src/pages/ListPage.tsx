import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { blankCvData } from '@cv/types';
import { api } from '../api';
import styles from './ListPage.module.css';

export function ListPage() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data: cvs, isLoading, isError } = useQuery({ queryKey: ['cvs'], queryFn: api.list });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['cvs'] });

  const create = useMutation({
    mutationFn: () => api.create({ title: 'Untitled', language: 'en', data: blankCvData() }),
    onSuccess: (cv: any) => nav(`/edit/${cv.id}`),
  });
  const duplicate = useMutation({ mutationFn: (id: string) => api.duplicate(id), onSuccess: invalidate });
  const remove = useMutation({ mutationFn: (id: string) => api.remove(id), onSuccess: invalidate });

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1>CV Builder</h1>
        <button className={styles.primary} onClick={() => create.mutate()}>New CV</button>
      </header>
      {isLoading && <p>Loading…</p>}
      {isError && <p className={styles.error}>Failed to load CVs.</p>}
      <div className={styles.grid}>
        {cvs?.map((cv) => (
          <div key={cv.id} className={styles.card}>
            <div className={styles.cardTop}>
              <span className={styles.title}>{cv.title}</span>
              <span className={styles.lang}>{cv.language.toUpperCase()}</span>
            </div>
            <div className={styles.updated}>Updated {new Date(cv.updatedAt).toLocaleString()}</div>
            <div className={styles.actions}>
              <button onClick={() => nav(`/edit/${cv.id}`)}>Edit</button>
              <button onClick={() => window.open(api.pdfUrl(cv.id), '_blank')}>Export PDF</button>
              <button onClick={() => duplicate.mutate(cv.id)}>Duplicate</button>
              <button className={styles.danger} onClick={() => { if (confirm(`Delete "${cv.title}"?`)) remove.mutate(cv.id); }}>Delete</button>
            </div>
          </div>
        ))}
        {cvs && cvs.length === 0 && <p>No CVs yet. Click "New CV".</p>}
      </div>
    </div>
  );
}
