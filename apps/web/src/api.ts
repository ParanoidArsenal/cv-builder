import type { CvData, Language } from '@cv/types';
export type CvSummary = { id:string; title:string; language:Language; photoPath:string|null; updatedAt:string };
export type Cv = CvSummary & { data: CvData };
const J = (r:Response) => { if(!r.ok) throw new Error(r.statusText); return r.json(); };
export const api = {
  list: (): Promise<CvSummary[]> => fetch('/api/cvs').then(J),
  get: (id:string): Promise<Cv> => fetch(`/api/cvs/${id}`).then(J),
  create: (b:Partial<Cv>) => fetch('/api/cvs',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(J),
  update: (id:string,b:Partial<Cv>) => fetch(`/api/cvs/${id}`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(J),
  remove: (id:string) => fetch(`/api/cvs/${id}`,{method:'DELETE'}),
  duplicate: (id:string,language?:Language) => fetch(`/api/cvs/${id}/duplicate${language?`?language=${language}`:''}`,{method:'POST'}).then(J),
  uploadPhoto: (id:string, blob:Blob) => { const fd=new FormData(); fd.append('file',blob,'photo.jpg'); return fetch(`/api/cvs/${id}/photo`,{method:'POST',body:fd}).then(J); },
  pdfUrl: (id:string) => `/api/cvs/${id}/pdf`,
};
