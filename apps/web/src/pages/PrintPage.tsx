import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { CvTemplate } from '../template/CvTemplate';
import { resolveDesign } from '@cv/types';
import '../print.css';

export function PrintPage() {
  const { id } = useParams();
  const { data } = useQuery({ queryKey: ['cv', id], queryFn: () => api.get(id!) });
  if (!data) return null;
  const margin = resolveDesign(data.data).pageMargin;
  return (<>
    <style>{`@page { size: A4; margin: ${margin}mm; }`}</style>
    <CvTemplate data={data.data} language={data.language} photoUrl={data.photoPath} />
  </>);
}
