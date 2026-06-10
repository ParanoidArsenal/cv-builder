import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { CvTemplate } from '../template/CvTemplate';
import '../print.css';

export function PrintPage() {
  const { id } = useParams();
  const { data } = useQuery({ queryKey: ['cv', id], queryFn: () => api.get(id!) });
  if (!data) return null;
  return <CvTemplate data={data.data} language={data.language} photoUrl={data.photoPath} />;
}
