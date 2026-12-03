import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/index.js';
import { errorMessage } from '../../api/axios.js';
import Loader from '../../components/Loader.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import Pagination from '../../components/Pagination.jsx';

const kinds = ['home', 'about', 'team', 'news', 'faq'];
const emptyContent = {
  kind: 'home', slug: '', title: '', summary: '', body: '', image: '', category: '', role: '', sortOrder: 0, isPublished: false,
};
function ContentPanel() {
  const client = useQueryClient();
  const [kind, setKind] = useState('home');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [id, setId] = useState('');
  const query = useQuery({
    queryKey: ['site-content', kind, search, page],
    queryFn: () => adminApi.siteContent({ kind, search, page, limit: 10 }),
  });
  const save = useMutation({
    mutationFn: () => id ? adminApi.updateSiteContent({ id, values: form }) : adminApi.createSiteContent(form),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['site-content'] });
      setForm(null);
      setId('');
      toast.success('Website content saved');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: adminApi.deleteSiteContent,
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['site-content'] });
      toast.success('Website content deleted');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function edit(row) {
    setId(row?._id || '');
    setForm(row ? {
      kind: row.kind, slug: row.slug, title: row.title, summary: row.summary || '', body: row.body || '',
      image: row.image || '', category: row.category || '', role: row.role || '', sortOrder: row.sortOrder || 0,
      isPublished: row.isPublished,
    } : { ...emptyContent, kind });
  }
  function change(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">Public website</p><h1>Website content</h1><p>Edit published website sections here; unpublished drafts stay private.</p></div>
        <button className="button" onClick={() => edit(null)}>Add content</button>
      </div>
      <section className="card">
        <div className="toolbar">
          <label>Section
            <select value={kind} onChange={(event) => { setKind(event.target.value); setPage(1); }}>
              {kinds.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
            </select>
          </label>
          <input aria-label="Search website content" placeholder="Search title or slug…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </div>
        {query.isPending ? <Loader /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : (
          <>
            <div className="table-wrap"><table>
              <thead><tr><th>Title</th><th>Slug</th><th>Section</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {query.data.content.map((row) => (
                  <tr key={row._id}>
                    <td>{row.title}</td><td>{row.slug}</td><td>{row.kind}</td><td>{row.isPublished ? 'Published' : 'Draft'}</td>
                    <td><button className="button secondary small" onClick={() => edit(row)}>Edit</button>{' '}
                      <button className="button secondary small" disabled={remove.isPending} onClick={() => { if (window.confirm(`Delete “${row.title}”?`)) remove.mutate(row._id); }}>Delete</button></td>
                  </tr>
                ))}
                {!query.data.content.length && <tr><td colSpan={5} className="muted">No content in this section yet.</td></tr>}
              </tbody>
            </table></div>
            <Pagination pagination={query.data.pagination} onPageChange={setPage} />
          </>
        )}
      </section>
      {form && <section className="card hms-form">
        <h2>{id ? 'Edit website content' : 'Add website content'}</h2>
        <form onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
          <fieldset className="hms-fields" disabled={save.isPending}>
            <label className="hms-field">Section<select value={form.kind} onChange={(event) => change('kind', event.target.value)}>{kinds.map((value) => <option key={value}>{value}</option>)}</select></label>
            <label className="hms-field">Title<input required maxLength={180} value={form.title} onChange={(event) => change('title', event.target.value)} /></label>
            <label className="hms-field">Slug<input required maxLength={120} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => change('slug', event.target.value)} /><small>Use lowercase letters, numbers and hyphens.</small></label>
            <label className="hms-field">Short description<input maxLength={500} value={form.summary} onChange={(event) => change('summary', event.target.value)} /></label>
            <label className="hms-field">Article / answer<textarea rows={8} maxLength={10000} value={form.body} onChange={(event) => change('body', event.target.value)} /></label>
            <label className="hms-field">Image path or URL<input maxLength={500} value={form.image} onChange={(event) => change('image', event.target.value)} placeholder="/images/hero-hotel.jpg" /></label>
            <label className="hms-field">Category<input maxLength={100} value={form.category} onChange={(event) => change('category', event.target.value)} /></label>
            <label className="hms-field">Role / subtitle<input maxLength={80} value={form.role} onChange={(event) => change('role', event.target.value)} /></label>
            <label className="hms-field">Display order<input type="number" min="-1000" max="10000" value={form.sortOrder} onChange={(event) => change('sortOrder', Number(event.target.value))} /></label>
            <label className="hms-field" style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}><input type="checkbox" checked={form.isPublished} onChange={(event) => change('isPublished', event.target.checked)} /> Publish on the public website</label>
          </fieldset>
          <div className="toolbar"><button className="button" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save content'}</button><button className="button secondary" type="button" disabled={save.isPending} onClick={() => { setForm(null); setId(''); }}>Cancel</button></div>
        </form>
      </section>}
    </>
  );
}

function InquiriesPanel() {
  const client = useQueryClient();
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const query = useQuery({ queryKey: ['site-inquiries', status, page], queryFn: () => adminApi.siteInquiries({ status, page, limit: 20 }) });
  const update = useMutation({
    mutationFn: adminApi.updateInquiryStatus,
    onSuccess: () => { client.invalidateQueries({ queryKey: ['site-inquiries'] }); toast.success('Inquiry status updated'); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <>
      <div className="toolbar"><label>Status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="open">Open</option><option value="resolved">Resolved</option></select></label></div>
      <section className="card">
        {query.isPending ? <Loader /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : (
          <>
            {query.data.inquiries.map((item) => <article className="hms-history" key={item._id}>
              <div className="toolbar"><div><strong>{item.subject}</strong><p>{item.name} · <a href={`mailto:${item.email}`}>{item.email}</a> · {item.hotel?.name || 'General inquiry'}</p></div>
                <button className="button secondary small" disabled={update.isPending} onClick={() => update.mutate({ id: item._id, status: item.status === 'open' ? 'resolved' : 'open' })}>{item.status === 'open' ? 'Mark resolved' : 'Reopen'}</button></div>
              <p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small>
            </article>)}
            {!query.data.inquiries.length && <p className="empty">No {status} inquiries.</p>}
            <Pagination pagination={query.data.pagination} onPageChange={setPage} />
          </>
        )}
      </section>
    </>
  );
}

export default function ManageWebsite() {
  const [panel, setPanel] = useState('content');
  return (
    <>
      <nav className="hms-tabs" aria-label="Website administration">
        <button className={`button ${panel === 'content' ? '' : 'secondary'}`} onClick={() => setPanel('content')}>Content</button>
        <button className={`button ${panel === 'inquiries' ? '' : 'secondary'}`} onClick={() => setPanel('inquiries')}>Contact messages</button>
      </nav>
      {panel === 'content' ? <ContentPanel /> : <InquiriesPanel />}
    </>
  );
}
