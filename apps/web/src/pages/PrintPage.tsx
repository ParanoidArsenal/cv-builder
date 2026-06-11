import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { CvRenderer } from '../template/CvRenderer';
import { resolveDesign } from '@cv/types';
import '../print.css';

export function PrintPage() {
  const { id } = useParams();
  const { data } = useQuery({ queryKey: ['cv', id], queryFn: () => api.get(id!) });
  if (!data) return null;
  const margin = resolveDesign(data.data).pageMargin;
  return (<>
    <style>{`@page { size: A4; margin: ${margin}mm; }`}</style>
    <CvRenderer data={data.data} language={data.language} photoUrl={data.photoPath} />
  </>);
}
