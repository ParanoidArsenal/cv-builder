import { useState } from 'react';
import Cropper from 'react-easy-crop';
import type { Area } from 'react-easy-crop';
import { api } from '../api';
import { getCroppedBlob } from './cropImage';

export function PhotoField({ cvId, photoUrl, onUploaded }: { cvId: string; photoUrl: string | null; onUploaded: (p: string) => void }) {
  const [src, setSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) { setSrc(URL.createObjectURL(f)); setZoom(1); setCrop({ x: 0, y: 0 }); } };
  const save = async () => {
    if (!src || !area) return;
    setBusy(true);
    try { const blob = await getCroppedBlob(src, area); const { photoPath } = await api.uploadPhoto(cvId, blob); onUploaded(photoPath); setSrc(null); }
    finally { setBusy(false); }
  };

  return (
    <div className="photo-field">
      {!src && (
        <div className="pf-current">
          {photoUrl ? <img src={photoUrl} className="pf-img" alt="" /> : <div className="pf-empty">No photo</div>}
          <label className="pf-upload">Choose photo<input type="file" accept="image/*" onChange={onFile} hidden /></label>
        </div>
      )}
      {src && (
        <div className="pf-edit">
          <div className="pf-cropper">
            <Cropper image={src} crop={crop} zoom={zoom} aspect={1} cropShape="round" showGrid={false}
              onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, a) => setArea(a)} />
          </div>
          <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={e => setZoom(Number(e.target.value))} />
          <div className="pf-btns">
            <button onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save photo'}</button>
            <button onClick={() => setSrc(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
