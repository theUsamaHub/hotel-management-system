import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, ImagePlus, Images, Star, Upload, X } from 'lucide-react';
import { api, errorMessage } from '../api/axios.js';
import { SITE_PHOTOS, photoUrl } from './site/media.js';

const MAX = 8;

/**
 * Ordered photo gallery for a room type. The first photo is the cover shown
 * on the website. Photos come from the hotel's built-in gallery, the media
 * library, or a new upload (uploading is limited to admins by the API).
 */
export default function RoomPhotosEditor({ value = [], onChange, canUpload = false, disabled = false }) {
  const [source, setSource] = useState(null); // 'gallery' | 'library' | null
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const full = value.length >= MAX;

  const library = useQuery({
    queryKey: ['media', 'room-photo-library'],
    queryFn: async () => (await api.get('/media', { params: { kind: 'image', page: 1, limit: 24 } })).data.media,
    enabled: source === 'library',
  });

  const add = (ref) => {
    if (value.includes(ref) || full) return;
    onChange([...value, ref]);
  };
  const remove = (ref) => onChange(value.filter((item) => item !== ref));
  const move = (index, delta) => {
    const next = [...value];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  const makeCover = (index) => {
    const next = [...value];
    const [item] = next.splice(index, 1);
    onChange([item, ...next]);
  };

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image (JPG, PNG or WebP).');
      return;
    }
    const body = new FormData();
    body.append('file', file);
    setUploading(true);
    try {
      const { data } = await api.post('/media', body);
      add(`media:${data.media._id}`);
      toast.success('Photo uploaded');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setUploading(false);
    }
  }

  return (
    <fieldset className="rp-editor" disabled={disabled}>
      <legend>
        Room photos <span className="muted">· {value.length}/{MAX} · first photo is the cover</span>
      </legend>

      {value.length ? (
        <ol className="rp-grid">
          {value.map((ref, index) => (
            <li key={ref} className={index === 0 ? 'is-cover' : undefined}>
              <img src={photoUrl(ref, { staff: true })} alt={`Room photo ${index + 1}`} loading="lazy" />
              {index === 0 && (
                <span className="rp-badge">
                  <Star size={11} aria-hidden="true" /> Cover
                </span>
              )}
              <div className="rp-tools">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label="Move photo earlier">
                  <ArrowLeft size={14} />
                </button>
                {index > 0 && (
                  <button type="button" onClick={() => makeCover(index)} aria-label="Make this the cover photo">
                    <Star size={14} />
                  </button>
                )}
                <button type="button" onClick={() => move(index, 1)} disabled={index === value.length - 1} aria-label="Move photo later">
                  <ArrowRight size={14} />
                </button>
                <button type="button" className="rp-remove" onClick={() => remove(ref)} aria-label="Remove photo">
                  <X size={14} />
                </button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rp-empty">No photos yet — the website shows photos from the hotel gallery until you add some.</p>
      )}

      <div className="rp-actions">
        {canUpload && (
          <>
            <button type="button" className="button secondary" onClick={() => fileRef.current?.click()} disabled={full || uploading}>
              <Upload size={15} aria-hidden="true" /> {uploading ? 'Uploading…' : 'Upload photo'}
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={upload} />
          </>
        )}
        <button
          type="button"
          className={`button secondary${source === 'gallery' ? ' is-on' : ''}`}
          onClick={() => setSource(source === 'gallery' ? null : 'gallery')}
          disabled={full}
          aria-expanded={source === 'gallery'}
        >
          <ImagePlus size={15} aria-hidden="true" /> Hotel gallery
        </button>
        <button
          type="button"
          className={`button secondary${source === 'library' ? ' is-on' : ''}`}
          onClick={() => setSource(source === 'library' ? null : 'library')}
          disabled={full}
          aria-expanded={source === 'library'}
        >
          <Images size={15} aria-hidden="true" /> Media library
        </button>
      </div>

      {source && !full && (
        <div className="rp-picker" role="listbox" aria-label={source === 'gallery' ? 'Hotel gallery photos' : 'Media library photos'}>
          {source === 'library' && library.isPending && <p className="muted">Loading media library…</p>}
          {source === 'library' && library.isError && <p className="muted">{errorMessage(library.error)}</p>}
          {source === 'library' && library.data?.length === 0 && (
            <p className="muted">No images in the media library yet{canUpload ? ' — use Upload photo.' : '.'}</p>
          )}
          {(source === 'gallery' ? SITE_PHOTOS : (library.data || []).map((item) => `media:${item._id}`)).map((ref) => {
            const chosen = value.includes(ref);
            return (
              <button
                type="button"
                key={ref}
                role="option"
                aria-selected={chosen}
                className={chosen ? 'is-chosen' : undefined}
                onClick={() => (chosen ? remove(ref) : add(ref))}
                title={chosen ? 'Remove from room' : 'Add to room'}
              >
                <img src={photoUrl(ref, { staff: true })} alt="" loading="lazy" />
              </button>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
