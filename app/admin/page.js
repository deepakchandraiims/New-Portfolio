'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload, X, Trash2, File as FileIcon, Loader2, Check, Plus, GripVertical,
  Download, ExternalLink, Search, FolderOpen, Sparkles, ArrowLeft, LogOut,
  ChevronDown, ChevronRight, Save, RotateCcw, Eye, EyeOff, Star, Image as ImageIcon,
  User, Briefcase, Award, BarChart3, LineChart, Layers, Settings, ShieldAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SEED_CONTENT, ACCENT_OPTIONS, CATEGORY_OPTIONS } from '@/lib/portfolio-data'
import { CATEGORY_META, formatBytes, previewUrl } from '@/lib/file-utils'

const TOKEN_KEY = 'portfolio_admin_token'

/* ========================== AUTH ========================== */

function useAdminToken() {
  const [token, setToken] = useState(null)
  useEffect(() => { setToken(typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null) }, [])
  const save = (t) => { localStorage.setItem(TOKEN_KEY, t); setToken(t) }
  const clear = () => { localStorage.removeItem(TOKEN_KEY); setToken(null) }
  return { token, save, clear }
}

const authHeaders = (token) => (token ? { 'x-admin-token': token } : {})

function LoginGate({ onAuthed }) {
  const [password, setPassword] = useState('')
  const [err, setErr] = useState(null)
  const [loading, setLoading] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setLoading(true); setErr(null)
    try {
      const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) })
      const data = await res.json()
      if (res.ok && data.token) onAuthed(data.token)
      else setErr(data.error || 'Login failed')
    } catch { setErr('Network error') } finally { setLoading(false) }
  }
  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative">
      <div className="absolute inset-0 noise-bg" />
      <div className="absolute inset-0 grid-bg opacity-40" />
      <form onSubmit={submit} className="relative z-10 w-full max-w-sm p-8 rounded-2xl glass shine-border">
        <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-amber-300 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30">
          <Settings className="h-5 w-5 text-neutral-900" />
        </div>
        <h1 className="mt-6 font-serif text-3xl tracking-tight">Admin sign in</h1>
        <p className="mt-2 text-[13px] text-neutral-400">Enter the password to manage site content and files.</p>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          autoFocus
          className="mt-6 w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400/40"
        />
        {err && <div className="mt-3 text-[12px] text-red-400">{err}</div>}
        <Button type="submit" disabled={loading} className="mt-5 w-full bg-amber-400 text-neutral-900 hover:bg-amber-300 h-10">
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
        <div className="mt-4 text-[11px] text-neutral-500">Default password: <span className="font-mono">admin</span> · change <span className="font-mono">ADMIN_PASSWORD</span> in .env.</div>
      </form>
    </div>
  )
}

/* ==================== SHARED FORM ATOMS ==================== */

const Label = ({ children }) => (<div className="text-[10px] uppercase tracking-widest text-neutral-500 mb-1.5">{children}</div>)

const Field = ({ label, hint, children }) => (
  <div>
    {label && <Label>{label}</Label>}
    {children}
    {hint && <div className="mt-1 text-[11px] text-neutral-500">{hint}</div>}
  </div>
)

const TextInput = ({ value = '', onChange, placeholder, className = '', ...rest }) => (
  <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} {...rest}
    className={`w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2 text-sm placeholder:text-neutral-500 focus:outline-none focus:border-amber-400/40 ${className}`} />
)

const TextArea = ({ value = '', onChange, placeholder, rows = 4 }) => (
  <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={rows}
    className="w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2 text-sm placeholder:text-neutral-500 focus:outline-none focus:border-amber-400/40 resize-y" />
)

const SelectInput = ({ value, onChange, options = [], placeholder }) => (
  <select value={value || ''} onChange={(e) => onChange(e.target.value)} className="w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400/40">
    {placeholder && <option value="" className="bg-neutral-950">{placeholder}</option>}
    {options.map((o) => <option key={o.value ?? o} value={o.value ?? o} className="bg-neutral-950">{o.label ?? o}</option>)}
  </select>
)

// ArrayOfStrings — comma/enter separated, chip UI
const StringListField = ({ items = [], onChange, placeholder = 'Add item…' }) => {
  const [draft, setDraft] = useState('')
  const add = (v) => { const t = (v ?? draft).trim(); if (!t) return; onChange([...(items || []), t]); setDraft('') }
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {items.map((it, i) => (
          <span key={i} className="inline-flex items-center gap-1 text-[12px] px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10">
            {it}
            <button onClick={() => onChange(items.filter((_, j) => j !== i))} className="text-neutral-500 hover:text-red-400"><X className="h-3 w-3" /></button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <TextInput value={draft} onChange={setDraft} placeholder={placeholder}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
        <button type="button" onClick={() => add()} className="text-[12px] px-3 py-2 rounded-lg bg-amber-400/15 text-amber-200 border border-amber-400/30 hover:bg-amber-400/25 transition">Add</button>
      </div>
    </div>
  )
}

// Object-list field with a per-row renderer
const ObjectListField = ({ items = [], onChange, newItem, render, addLabel = 'Add', minimalOnEmpty }) => {
  const add = () => onChange([...(items || []), (typeof newItem === 'function' ? newItem() : { ...newItem })])
  const remove = (i) => onChange((items || []).filter((_, j) => j !== i))
  const update = (i, patch) => onChange((items || []).map((it, j) => (j === i ? { ...it, ...patch } : it)))
  const move = (i, dir) => {
    const arr = [...(items || [])]
    const j = i + dir
    if (j < 0 || j >= arr.length) return
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    onChange(arr)
  }
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="p-3 rounded-lg border border-white/[0.08] bg-white/[0.02]">
          <div className="flex items-start gap-3">
            <div className="flex flex-col gap-1 pt-1 text-neutral-500">
              <button type="button" onClick={() => move(i, -1)} className="hover:text-white" title="Move up">↑</button>
              <button type="button" onClick={() => move(i, +1)} className="hover:text-white" title="Move down">↓</button>
            </div>
            <div className="flex-1">{render(it, (patch) => update(i, patch), i)}</div>
            <button type="button" onClick={() => remove(i)} className="text-neutral-500 hover:text-red-400" title="Remove"><Trash2 className="h-4 w-4" /></button>
          </div>
        </div>
      ))}
      {(!items || items.length === 0) && !minimalOnEmpty && <div className="text-[12px] text-neutral-500 italic">None yet.</div>}
      <button type="button" onClick={add} className="inline-flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition">
        <Plus className="h-3.5 w-3.5" /> {addLabel}
      </button>
    </div>
  )
}

/* ==================== FILE MANAGER (existing, preserved) ==================== */

const ALL_PROJECTS_STATIC = (projects) => [{ id: '', title: '— Unassigned —' }, ...(projects || []).map((p) => ({ id: p.id, title: p.title }))]

function useFiles(token) {
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const refresh = useCallback(async () => {
    setLoading(true)
    try { const r = await fetch('/api/files'); const data = await r.json(); setFiles(Array.isArray(data) ? data : []) }
    catch (e) { console.error(e) } finally { setLoading(false) }
  }, [])
  useEffect(() => { refresh() }, [refresh])
  return { files, setFiles, loading, refresh }
}

function UploadDropzone({ token, projects, onUploaded }) {
  const [dragOver, setDragOver] = useState(false)
  const [queue, setQueue] = useState([])
  const [projectId, setProjectId] = useState('')
  const inputRef = useRef(null)
  const projectTitle = useMemo(() => (projects || []).find((p) => p.id === projectId)?.title || null, [projectId, projects])
  const uploadOne = useCallback((item) => new Promise((resolve) => {
    const form = new FormData()
    form.append('file', item.file)
    if (projectId) { form.append('projectId', projectId); if (projectTitle) form.append('projectTitle', projectTitle) }
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/files/upload')
    if (token) xhr.setRequestHeader('x-admin-token', token)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) { const pct = Math.round((e.loaded / e.total) * 100); setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, progress: pct } : x))) }
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try { const res = JSON.parse(xhr.responseText); setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'done', progress: 100 } : x))); onUploaded?.(res.file) }
        catch { setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'error', error: 'bad response' } : x))) }
      } else { let msg = `HTTP ${xhr.status}`; try { msg = JSON.parse(xhr.responseText).error || msg } catch {}; setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'error', error: msg } : x))) }
      resolve()
    }
    xhr.onerror = () => { setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'error', error: 'network error' } : x))); resolve() }
    xhr.send(form)
  }), [projectId, projectTitle, onUploaded, token])
  const addFiles = useCallback((files) => {
    const list = Array.from(files || []); if (list.length === 0) return
    const items = list.map((f) => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, file: f, progress: 0, status: 'uploading' }))
    setQueue((q) => [...items, ...q])
    ;(async () => { for (const it of items) await uploadOne(it) })()
  }, [uploadOne])
  const onDrop = (e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer?.files) }
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <Label>Attach to project</Label>
        <select value={projectId} onChange={(e) => setProjectId(e.target.value)}
          className="bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400/40 min-w-[260px]">
          {ALL_PROJECTS_STATIC(projects).map((p) => (<option key={p.id} value={p.id} className="bg-neutral-950">{p.title}</option>))}
        </select>
      </div>
      <div onDragOver={(e) => { e.preventDefault(); setDragOver(true) }} onDragLeave={() => setDragOver(false)} onDrop={onDrop} onClick={() => inputRef.current?.click()}
        className={`relative rounded-2xl border-2 border-dashed cursor-pointer p-10 text-center transition-all ${dragOver ? 'border-amber-400 bg-amber-400/[0.05]' : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]'}`}>
        <input ref={inputRef} type="file" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} accept=".pdf,.docx,.doc,.xlsx,.xls,.pptx,.ppt,.csv,.md,.zip,.py,.sql,.txt,image/*,video/*" />
        <div className="mx-auto h-12 w-12 rounded-full bg-amber-400/15 border border-amber-400/30 flex items-center justify-center"><Upload className="h-5 w-5 text-amber-300" /></div>
        <div className="mt-4 font-serif text-2xl tracking-tight">Drop files or click to upload</div>
        <div className="mt-1 text-[13px] text-neutral-400">PDF, Excel, PowerPoint, Word, CSV, Markdown, ZIP, Python, SQL, images, videos · up to 50 MB each</div>
      </div>
      <AnimatePresence>
        {queue.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
            {queue.map((it) => (
              <div key={it.id} className="p-3 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-3">
                <FileIcon className="h-4 w-4 text-neutral-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[13px] truncate">{it.file.name}</div>
                    <div className="text-[11px] text-neutral-500 shrink-0">{formatBytes(it.file.size)}</div>
                  </div>
                  <div className="mt-1.5 h-1 w-full rounded-full bg-white/5 overflow-hidden">
                    <div className={`h-full transition-all ${it.status === 'error' ? 'bg-red-500' : it.status === 'done' ? 'bg-emerald-400' : 'bg-amber-400'}`} style={{ width: `${it.progress}%` }} />
                  </div>
                  {it.status === 'error' && <div className="mt-1 text-[11px] text-red-400">{it.error}</div>}
                </div>
                <div className="shrink-0">
                  {it.status === 'uploading' && <Loader2 className="h-4 w-4 text-amber-400 animate-spin" />}
                  {it.status === 'done' && <Check className="h-4 w-4 text-emerald-400" />}
                  {it.status === 'error' && <X className="h-4 w-4 text-red-400" />}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function FilePreviewDialog({ file, open, onClose }) {
  const [text, setText] = useState(null)
  const isRawText = file && ['csv', 'markdown', 'python', 'sql', 'other'].includes(file.category) && file.size < 200 * 1024
  useEffect(() => {
    setText(null); if (!open || !isRawText || !file) return
    fetch(file.publicUrl).then((r) => r.text()).then(setText).catch(() => setText('(preview unavailable)'))
  }, [open, isRawText, file])
  if (!file) return null
  const url = previewUrl(file)
  const meta = CATEGORY_META[file.category] || CATEGORY_META.other
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-5xl bg-neutral-950 border-white/10 p-0 max-h-[92vh] overflow-hidden flex flex-col">
        <DialogHeader className="p-6 pb-3 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className={`h-10 w-10 rounded-lg bg-gradient-to-br ${meta.accent} flex items-center justify-center`}><span className="font-serif text-xl text-white/70">{meta.emoji}</span></div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="font-serif text-xl tracking-tight truncate">{file.label || file.originalName}</DialogTitle>
              <div className="text-[11px] uppercase tracking-widest text-neutral-500 mt-0.5">{meta.label} · {formatBytes(file.size)}</div>
            </div>
            <a href={file.publicUrl} download target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition"><Download className="h-3.5 w-3.5" /> Download</a>
            <a href={file.publicUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition"><ExternalLink className="h-3.5 w-3.5" /> Open</a>
          </div>
        </DialogHeader>
        <div className="flex-1 min-h-0 bg-black/60">
          {file.category === 'image' && (<img src={file.publicUrl} alt={file.label} className="max-h-[75vh] mx-auto" />)}
          {file.category === 'video' && (<video src={file.publicUrl} controls className="w-full max-h-[75vh]" />)}
          {(file.category === 'pdf' || ['word', 'excel', 'powerpoint'].includes(file.category)) && (<iframe src={url} className="w-full h-[75vh]" title={file.label} />)}
          {isRawText && (<pre className="p-6 text-[12.5px] text-neutral-300 leading-relaxed overflow-auto max-h-[75vh] whitespace-pre-wrap font-mono bg-black/40">{text ?? 'Loading…'}</pre>)}
          {!['image', 'video', 'pdf', 'word', 'excel', 'powerpoint'].includes(file.category) && !isRawText && (
            <div className="p-10 text-center text-neutral-400 text-sm">No in-browser preview available. <a href={file.publicUrl} target="_blank" rel="noreferrer" className="text-amber-300 underline">Open the file</a>.</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function FileCard({ f, token, projects, onDelete, onOpen, onReassign }) {
  const meta = CATEGORY_META[f.category] || CATEGORY_META.other
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const handleDelete = async () => {
    if (!confirm(`Delete "${f.label || f.originalName}"?`)) return
    setBusy(true)
    try { const res = await fetch(`/api/files/${f.id}`, { method: 'DELETE', headers: authHeaders(token) }); if (res.ok) onDelete(f.id) }
    finally { setBusy(false) }
  }
  return (
    <div className="group relative rounded-2xl overflow-hidden bg-neutral-950 border border-white/[0.06] hover:border-white/15 transition-all">
      <button onClick={() => onOpen(f)} className="block w-full text-left">
        <div className={`relative aspect-video overflow-hidden bg-gradient-to-br ${meta.accent}`}>
          {f.category === 'image' ? (<img src={f.publicUrl} alt={f.label} className="absolute inset-0 w-full h-full object-cover" />) : (<div className="absolute inset-0 flex items-center justify-center"><span className="font-serif text-[120px] text-white/[0.09] leading-none select-none">{meta.emoji}</span></div>)}
          <div className="absolute top-3 left-3 glass rounded-full px-2 py-0.5 text-[10px]">{meta.label}</div>
          <div className="absolute top-3 right-3 text-[10px] text-white/60 font-mono">{formatBytes(f.size)}</div>
        </div>
        <div className="p-4">
          <div className="text-[13.5px] truncate font-medium">{f.label || f.originalName}</div>
          <div className="mt-1 text-[11px] text-neutral-500 truncate">{f.projectTitle || 'Unassigned'}</div>
        </div>
      </button>
      <div className="absolute bottom-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
        <button onClick={() => setEditing(true)} className="h-7 w-7 rounded-full bg-black/70 hover:bg-white/20 border border-white/10 flex items-center justify-center" title="Reassign"><FolderOpen className="h-3.5 w-3.5" /></button>
        <a href={f.publicUrl} target="_blank" rel="noreferrer" className="h-7 w-7 rounded-full bg-black/70 hover:bg-white/20 border border-white/10 flex items-center justify-center" title="Open"><ExternalLink className="h-3.5 w-3.5" /></a>
        <button disabled={busy} onClick={handleDelete} className="h-7 w-7 rounded-full bg-black/70 hover:bg-red-500 border border-white/10 flex items-center justify-center" title="Delete">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}</button>
      </div>
      {editing && (
        <Dialog open={editing} onOpenChange={(v) => !v && setEditing(false)}>
          <DialogContent className="max-w-md bg-neutral-950 border-white/10">
            <DialogHeader><DialogTitle className="font-serif text-xl">Reassign file</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <Field label="Label"><TextInput defaultValue={f.label || f.originalName} id="lbl" onChange={() => {}} /></Field>
              <Field label="Project">
                <select defaultValue={f.projectId || ''} id="pid" className="w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400/40">
                  {ALL_PROJECTS_STATIC(projects).map((p) => (<option key={p.id} value={p.id} className="bg-neutral-950">{p.title}</option>))}
                </select>
              </Field>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setEditing(false)} className="bg-transparent border-white/10">Cancel</Button>
                <Button onClick={async () => {
                  const lbl = document.getElementById('lbl').value
                  const pid = document.getElementById('pid').value
                  const pt = (projects || []).find((p) => p.id === pid)?.title || null
                  const r = await fetch(`/api/files/${f.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...authHeaders(token) }, body: JSON.stringify({ label: lbl, projectId: pid || null, projectTitle: pt }) })
                  if (r.ok) { onReassign(f.id, { label: lbl, projectId: pid || null, projectTitle: pt }); setEditing(false) }
                }} className="bg-amber-400 text-neutral-900 hover:bg-amber-300">Save</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

function FilesTab({ token, projects }) {
  const { files, setFiles, loading, refresh } = useFiles(token)
  const [search, setSearch] = useState('')
  const [cat, setCat] = useState('all')
  const [proj, setProj] = useState('all')
  const [preview, setPreview] = useState(null)
  const CATS = ['all', 'pdf', 'excel', 'powerpoint', 'word', 'image', 'video', 'csv', 'markdown', 'python', 'sql', 'zip', 'other']
  const filtered = useMemo(() => files.filter((f) => {
    if (cat !== 'all' && f.category !== cat) return false
    if (proj === 'unassigned' ? !!f.projectId : proj !== 'all' && f.projectId !== proj) return false
    if (search && !`${f.label} ${f.originalName} ${f.projectTitle || ''}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  }), [files, cat, proj, search])
  return (
    <div>
      <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5">
        <UploadDropzone token={token} projects={projects} onUploaded={(f) => setFiles((prev) => [f, ...prev])} />
      </div>
      <div className="mt-8 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[260px] max-w-md">
          <Search className="h-4 w-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search files…" className="w-full bg-white/[0.03] border border-white/10 rounded-full pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-amber-400/40" />
        </div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="bg-white/[0.03] border border-white/10 rounded-full px-4 py-2 text-sm focus:outline-none">
          {CATS.map((c) => (<option key={c} value={c} className="bg-neutral-950">{c === 'all' ? 'All types' : (CATEGORY_META[c]?.label || c)}</option>))}
        </select>
        <select value={proj} onChange={(e) => setProj(e.target.value)} className="bg-white/[0.03] border border-white/10 rounded-full px-4 py-2 text-sm focus:outline-none">
          <option value="all" className="bg-neutral-950">All projects</option>
          <option value="unassigned" className="bg-neutral-950">— Unassigned —</option>
          {(projects || []).map((p) => (<option key={p.id} value={p.id} className="bg-neutral-950">{p.title}</option>))}
        </select>
        <button onClick={refresh} className="text-[12px] text-neutral-400 hover:text-white transition px-3 py-2 rounded-full border border-white/10 hover:bg-white/5">Refresh</button>
        <div className="ml-auto text-[12px] text-neutral-500">{loading ? 'Loading…' : `${filtered.length} of ${files.length} files`}</div>
      </div>
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map((f) => (
          <FileCard key={f.id} f={f} token={token} projects={projects} onDelete={(id) => setFiles((prev) => prev.filter((x) => x.id !== id))} onOpen={setPreview} onReassign={(id, patch) => setFiles((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)))} />
        ))}
      </div>
      {!loading && filtered.length === 0 && (
        <div className="mt-10 p-16 rounded-2xl border border-dashed border-white/10 text-center text-neutral-400">
          <FolderOpen className="h-8 w-8 mx-auto text-neutral-500" />
          <div className="mt-3 font-serif text-xl">No files yet</div>
          <div className="text-[13px] mt-1">Drop your first PDF, deck or model above.</div>
        </div>
      )}
      <FilePreviewDialog file={preview} open={!!preview} onClose={() => setPreview(null)} />
    </div>
  )
}

/* ==================== CONTENT EDITOR SECTIONS ==================== */

function OwnerEditor({ owner, onChange, imageFiles }) {
  const set = (k, v) => onChange({ ...owner, [k]: v })
  const setMetric = (i, patch) => set('metrics', (owner.metrics || []).map((m, j) => (j === i ? { ...m, ...patch } : m)))
  const imageOptions = [{ label: '— None (use default) —', value: '' }, ...imageFiles.map((f) => ({ label: f.label || f.originalName, value: f.publicUrl }))]
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Name"><TextInput value={owner.name} onChange={(v) => set('name', v)} /></Field>
        <Field label="Role headline"><TextInput value={owner.role} onChange={(v) => set('role', v)} placeholder="Strategic Finance · Corporate Strategy · …" /></Field>
        <Field label="Current title (shown on portrait card)"><TextInput value={owner.currentRole || ''} onChange={(v) => set('currentRole', v)} placeholder="Associate · M&A + Strategic Finance" /></Field>
        <Field label="Location"><TextInput value={owner.location} onChange={(v) => set('location', v)} /></Field>
        <Field label="Email"><TextInput value={owner.email} onChange={(v) => set('email', v)} /></Field>
        <Field label="LinkedIn URL"><TextInput value={owner.linkedin} onChange={(v) => set('linkedin', v)} /></Field>
        <Field label="Resume URL" hint="Paste a public URL — or upload in the Files tab and paste the URL here."><TextInput value={owner.resumeUrl || ''} onChange={(v) => set('resumeUrl', v)} placeholder="https://…" /></Field>
        <Field label="Portrait image (from uploads)">
          <SelectInput value={owner.portraitUrl || ''} onChange={(v) => set('portraitUrl', v)} options={imageOptions} />
        </Field>
      </div>
      <Field label="Hero tagline (appears under name)"><TextArea value={owner.tagline} onChange={(v) => set('tagline', v)} rows={2} /></Field>
      <Field label="Bio (appears in Contact section)"><TextArea value={owner.bio} onChange={(v) => set('bio', v)} rows={3} /></Field>
      <Field label="Availability (Recruiter-mode banner)"><TextArea value={owner.availability} onChange={(v) => set('availability', v)} rows={2} /></Field>
      <div>
        <Label>Hero metrics (4 recommended)</Label>
        <ObjectListField items={owner.metrics || []} onChange={(v) => set('metrics', v)} newItem={{ value: '', label: '' }} addLabel="Add metric" render={(m, u) => (
          <div className="grid grid-cols-2 gap-2">
            <TextInput value={m.value} onChange={(v) => u({ value: v })} placeholder="$4.8B+" />
            <TextInput value={m.label} onChange={(v) => u({ label: v })} placeholder="Transactions supported" />
          </div>
        )} />
      </div>
    </div>
  )
}

function ChaptersEditor({ chapters, onChange }) {
  const [why, how] = chapters
  const setWhy = (patch) => onChange([{ ...why, ...patch }, how])
  const setHow = (patch) => onChange([why, { ...how, ...patch }])
  return (
    <div className="space-y-8">
      <div className="p-5 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="text-[11px] uppercase tracking-widest text-amber-300/80">Chapter I</div>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Kicker"><TextInput value={why.kicker} onChange={(v) => setWhy({ kicker: v })} /></Field>
          <Field label="Title"><TextInput value={why.title} onChange={(v) => setWhy({ title: v })} /></Field>
        </div>
        <Field label="Body"><TextArea value={why.body} onChange={(v) => setWhy({ body: v })} rows={4} /></Field>
      </div>
      <div className="p-5 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="text-[11px] uppercase tracking-widest text-amber-300/80">Chapter II</div>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Kicker"><TextInput value={how.kicker} onChange={(v) => setHow({ kicker: v })} /></Field>
          <Field label="Title"><TextInput value={how.title} onChange={(v) => setHow({ title: v })} /></Field>
        </div>
        <div className="mt-4">
          <Label>Principles (4 recommended)</Label>
          <ObjectListField items={how.principles || []} onChange={(v) => setHow({ principles: v })} newItem={{ t: '', d: '' }} addLabel="Add principle" render={(p, u) => (
            <div className="space-y-2">
              <TextInput value={p.t} onChange={(v) => u({ t: v })} placeholder="Assumptions are the product." />
              <TextArea value={p.d} onChange={(v) => u({ d: v })} placeholder="A model is only as valuable as…" rows={2} />
            </div>
          )} />
        </div>
      </div>
    </div>
  )
}

function ProjectRow({ p, expanded, onToggle, onChange, onDelete, imageFiles }) {
  const set = (k, v) => onChange({ ...p, [k]: v })
  const imageOptions = [{ label: '— None (use gradient + emoji) —', value: '' }, ...imageFiles.map((f) => ({ label: f.label || f.originalName, value: f.publicUrl }))]
  return (
    <div className={`rounded-xl border ${expanded ? 'border-amber-400/30 bg-amber-400/[0.02]' : 'border-white/[0.06] bg-white/[0.02] hover:border-white/15'} transition`}>
      <button onClick={onToggle} className="w-full text-left px-4 py-3 flex items-center gap-3">
        <div className={`h-10 w-10 rounded-lg bg-gradient-to-br ${p.accent} flex items-center justify-center shrink-0 overflow-hidden`}>
          {p.coverImageUrl ? <img src={p.coverImageUrl} alt="" className="w-full h-full object-cover" /> : <span className="font-serif text-2xl text-white/70">{p.coverEmoji || '◇'}</span>}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="text-[10px] uppercase tracking-widest text-neutral-500">{p.category}</div>
            {p.featured && <div className="text-[10px] text-amber-300"><Star className="h-3 w-3 inline mr-1" />Featured</div>}
            {p.hidden && <div className="text-[10px] text-neutral-500"><EyeOff className="h-3 w-3 inline mr-1" />Hidden</div>}
          </div>
          <div className="mt-0.5 font-serif text-lg truncate">{p.title || <span className="italic text-neutral-500">(untitled)</span>}</div>
        </div>
        {expanded ? <ChevronDown className="h-4 w-4 text-neutral-500" /> : <ChevronRight className="h-4 w-4 text-neutral-500" />}
      </button>
      {expanded && (
        <div className="px-4 pb-5 border-t border-white/5">
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="ID / slug (immutable-ish)"><TextInput value={p.id} onChange={(v) => set('id', v)} placeholder="ma-tmt-2b" /></Field>
            <Field label="Title"><TextInput value={p.title} onChange={(v) => set('title', v)} /></Field>
            <Field label="Category"><SelectInput value={p.category} onChange={(v) => set('category', v)} options={CATEGORY_OPTIONS} /></Field>
            <Field label="Industry"><TextInput value={p.industry} onChange={(v) => set('industry', v)} /></Field>
            <Field label="Year"><TextInput type="number" value={p.year} onChange={(v) => set('year', Number(v) || p.year)} /></Field>
            <Field label="Reading minutes"><TextInput type="number" value={p.readingMinutes} onChange={(v) => set('readingMinutes', Number(v) || 0)} /></Field>
            <Field label="Impact (one-liner)"><TextInput value={p.impact} onChange={(v) => set('impact', v)} placeholder="$2.4B enterprise value; 3 confirmatory bids" /></Field>
            <Field label="Cover emoji / symbol"><TextInput value={p.coverEmoji || ''} onChange={(v) => set('coverEmoji', v)} placeholder="⌘ ∫ ◐ …" /></Field>
            <Field label="Accent gradient">
              <SelectInput value={p.accent} onChange={(v) => set('accent', v)} options={ACCENT_OPTIONS} />
            </Field>
            <Field label="Cover image (optional, overrides emoji)">
              <SelectInput value={p.coverImageUrl || ''} onChange={(v) => set('coverImageUrl', v)} options={imageOptions} />
            </Field>
          </div>
          <div className="mt-4 flex items-center gap-6">
            <label className="flex items-center gap-2 text-[13px]">
              <Switch checked={!!p.featured} onCheckedChange={(v) => set('featured', v)} className="data-[state=checked]:bg-amber-500" />
              <span>Featured (shows in Recruiter Mode)</span>
            </label>
            <label className="flex items-center gap-2 text-[13px]">
              <Switch checked={!!p.hidden} onCheckedChange={(v) => set('hidden', v)} className="data-[state=checked]:bg-neutral-500" />
              <span>Hidden (confidential — not shown publicly)</span>
            </label>
          </div>
          <div className="mt-5">
            <Field label="Executive summary (Recruiter summary block)"><TextArea value={p.executiveSummary} onChange={(v) => set('executiveSummary', v)} rows={4} /></Field>
          </div>
          <div className="mt-4">
            <Field label="Business problem"><TextArea value={p.problem} onChange={(v) => set('problem', v)} rows={3} /></Field>
          </div>
          <div className="mt-4">
            <Label>Metrics (3 recommended)</Label>
            <ObjectListField items={p.metrics || []} onChange={(v) => set('metrics', v)} newItem={{ k: '', v: '' }} addLabel="Add metric" render={(m, u) => (
              <div className="grid grid-cols-2 gap-2">
                <TextInput value={m.v} onChange={(v) => u({ v })} placeholder="$2.4B" />
                <TextInput value={m.k} onChange={(v) => u({ k: v })} placeholder="EV" />
              </div>
            )} />
          </div>
          <div className="mt-4">
            <Label>Approach (numbered steps)</Label>
            <ObjectListField items={(p.approach || []).map((s) => ({ s }))} onChange={(v) => set('approach', v.map((x) => x.s))} newItem={{ s: '' }} addLabel="Add step" render={(x, u) => (
              <TextArea value={x.s} onChange={(v) => u({ s: v })} rows={2} placeholder="Rebuilt the three-statement operating model bottoms-up from cohort ARR data." />
            )} />
          </div>
          <div className="mt-4">
            <Label>Deliverables</Label>
            <StringListField items={p.deliverables || []} onChange={(v) => set('deliverables', v)} placeholder="Operating model (Excel)" />
          </div>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Tools</Label>
              <StringListField items={p.tools || []} onChange={(v) => set('tools', v)} placeholder="Excel" />
            </div>
            <div>
              <Label>Tags</Label>
              <StringListField items={p.tags || []} onChange={(v) => set('tags', v)} placeholder="M&A" />
            </div>
          </div>
          <div className="mt-4">
            <Field label="Key learning (pull quote)"><TextArea value={p.learnings} onChange={(v) => set('learnings', v)} rows={2} /></Field>
          </div>
          <div className="mt-6 flex items-center justify-between">
            <button onClick={() => { if (confirm(`Delete project "${p.title}"?`)) onDelete() }} className="text-[12px] text-red-400 hover:text-red-300 inline-flex items-center gap-1.5"><Trash2 className="h-3.5 w-3.5" /> Delete project</button>
          </div>
        </div>
      )}
    </div>
  )
}

function ProjectsEditor({ projects, onChange, imageFiles }) {
  const [openId, setOpenId] = useState(null)
  const add = () => {
    const newP = {
      id: `new-${Date.now().toString(36)}`, title: 'New project', category: 'M&A', industry: 'Industry', year: new Date().getFullYear(),
      accent: ACCENT_OPTIONS[0], coverEmoji: '◇', tags: [], tools: [], impact: '', metrics: [],
      featured: false, hidden: false, executiveSummary: '', problem: '', approach: [], deliverables: [],
      learnings: '', readingMinutes: 5,
    }
    onChange([newP, ...projects])
    setOpenId(newP.id)
  }
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="text-[13px] text-neutral-400">{projects.length} project{projects.length === 1 ? '' : 's'}</div>
        <button onClick={add} className="inline-flex items-center gap-1.5 text-[13px] px-3 py-2 rounded-full bg-amber-400 text-neutral-900 font-medium hover:bg-amber-300 transition"><Plus className="h-4 w-4" /> New project</button>
      </div>
      <div className="space-y-2">
        {projects.map((p) => (
          <ProjectRow key={p.id} p={p} expanded={openId === p.id} onToggle={() => setOpenId(openId === p.id ? null : p.id)} onChange={(np) => onChange(projects.map((x) => (x.id === p.id ? np : x)))} onDelete={() => onChange(projects.filter((x) => x.id !== p.id))} imageFiles={imageFiles} />
        ))}
      </div>
    </div>
  )
}

function SkillsEditor({ skills, onChange }) {
  return (
    <ObjectListField items={skills} onChange={onChange} newItem={{ group: 'New group', items: [] }} addLabel="Add group" render={(g, u) => (
      <div className="space-y-3">
        <Field label="Group name"><TextInput value={g.group} onChange={(v) => u({ group: v })} placeholder="Finance & Valuation" /></Field>
        <Field label="Skills"><StringListField items={g.items || []} onChange={(v) => u({ items: v })} placeholder="DCF" /></Field>
      </div>
    )} />
  )
}

function ExperienceEditor({ experience, onChange }) {
  return (
    <ObjectListField items={experience} onChange={onChange} newItem={{ company: 'New Company', role: '', period: '', location: '', bullets: [] }} addLabel="Add experience" render={(e, u) => (
      <div className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Company"><TextInput value={e.company} onChange={(v) => u({ company: v })} /></Field>
          <Field label="Role"><TextInput value={e.role} onChange={(v) => u({ role: v })} /></Field>
          <Field label="Period"><TextInput value={e.period} onChange={(v) => u({ period: v })} placeholder="2023 — Present" /></Field>
          <Field label="Location"><TextInput value={e.location} onChange={(v) => u({ location: v })} /></Field>
        </div>
        <Field label="Bullets"><StringListField items={e.bullets || []} onChange={(v) => u({ bullets: v })} placeholder="Led modelling on 6 sell-side mandates…" /></Field>
      </div>
    )} />
  )
}

function CategoriesEditor({ categories, onChange }) {
  return (
    <Field label="Category chips (order shown on the site)">
      <StringListField items={categories || []} onChange={onChange} placeholder="M&A" />
    </Field>
  )
}

function ContentTab({ token, imageFiles }) {
  const [content, setContent] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState(null)
  const [section, setSection] = useState('owner')

  useEffect(() => {
    fetch('/api/content').then((r) => r.json()).then((d) => setContent({ ...SEED_CONTENT, ...d })).catch(() => setContent(SEED_CONTENT))
  }, [])

  const patch = (k, v) => { setContent((c) => ({ ...c, [k]: v })); setDirty(true) }

  const save = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/content', { method: 'PUT', headers: { 'Content-Type': 'application/json', ...authHeaders(token) }, body: JSON.stringify(content) })
      if (res.ok) { setSavedAt(new Date()); setDirty(false) }
      else { const d = await res.json(); alert(d.error || 'Save failed') }
    } finally { setSaving(false) }
  }

  const reset = async () => {
    if (!confirm('Reset ALL content to defaults? This will overwrite all your edits.')) return
    const res = await fetch('/api/content/reset', { method: 'POST', headers: authHeaders(token) })
    if (res.ok) { const d = await res.json(); setContent(d.content); setDirty(false); setSavedAt(new Date()) }
  }

  if (!content) return <div className="p-10 text-center text-neutral-400">Loading content…</div>

  const sections = [
    { id: 'owner', label: 'Owner', icon: User },
    { id: 'chapters', label: 'Chapters', icon: Layers },
    { id: 'projects', label: 'Projects', icon: Briefcase },
    { id: 'skills', label: 'Skills', icon: Award },
    { id: 'experience', label: 'Experience', icon: LineChart },
    { id: 'categories', label: 'Categories', icon: BarChart3 },
    { id: 'danger', label: 'Danger zone', icon: ShieldAlert },
  ]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6">
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="p-2 rounded-xl bg-white/[0.02] border border-white/5">
          {sections.map((s) => {
            const Icon = s.icon
            return (
              <button key={s.id} onClick={() => setSection(s.id)} className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] transition ${section === s.id ? 'bg-amber-400/15 text-amber-200 border border-amber-400/20' : 'text-neutral-300 hover:bg-white/[0.04] border border-transparent'}`}>
                <Icon className="h-3.5 w-3.5" /> {s.label}
              </button>
            )
          })}
        </div>
      </aside>
      <div>
        <div className="sticky top-0 z-30 -mx-6 px-6 -mt-2 pt-2 pb-3 bg-[#0A0A0B]/85 backdrop-blur border-b border-white/5 flex items-center justify-between gap-3">
          <div className="text-[12px] text-neutral-500">
            {dirty ? <span className="text-amber-300">Unsaved changes</span> : savedAt ? <span>Saved {savedAt.toLocaleTimeString()}</span> : 'All up to date'}
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={save} disabled={saving || !dirty} className="bg-amber-400 text-neutral-900 hover:bg-amber-300 rounded-full h-9">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <Save className="h-3.5 w-3.5 mr-1.5" />}
              Save changes
            </Button>
          </div>
        </div>

        <div className="mt-6">
          {section === 'owner' && <OwnerEditor owner={content.owner} onChange={(v) => patch('owner', v)} imageFiles={imageFiles} />}
          {section === 'chapters' && <ChaptersEditor chapters={content.chapters} onChange={(v) => patch('chapters', v)} />}
          {section === 'projects' && <ProjectsEditor projects={content.projects} onChange={(v) => patch('projects', v)} imageFiles={imageFiles} />}
          {section === 'skills' && <SkillsEditor skills={content.skills} onChange={(v) => patch('skills', v)} />}
          {section === 'experience' && <ExperienceEditor experience={content.experience} onChange={(v) => patch('experience', v)} />}
          {section === 'categories' && <CategoriesEditor categories={content.categories} onChange={(v) => patch('categories', v)} />}
          {section === 'danger' && (
            <div className="p-6 rounded-2xl border border-red-500/30 bg-red-500/[0.03]">
              <div className="flex items-center gap-2 text-red-300"><ShieldAlert className="h-4 w-4" /> <span className="font-medium">Danger zone</span></div>
              <p className="mt-3 text-[14px] text-neutral-300 max-w-lg">Reset every content section back to the seeded sample content. Your uploaded files are not touched.</p>
              <Button onClick={reset} className="mt-5 bg-red-500 hover:bg-red-400 text-white h-9 rounded-full">
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reset all content to defaults
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ==================== MAIN ADMIN SHELL ==================== */

export default function AdminPage() {
  const { token, save: saveToken, clear: clearToken } = useAdminToken()
  const [tab, setTab] = useState('content')
  const [projectsForFiles, setProjectsForFiles] = useState([])
  const [imageFiles, setImageFiles] = useState([])
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])
  useEffect(() => {
    // fetch projects list for file attach dropdowns
    fetch('/api/content').then((r) => r.json()).then((d) => setProjectsForFiles((d?.projects || []).map((p) => ({ id: p.id, title: p.title })))).catch(() => {})
    // fetch image files for portrait/cover selectors
    fetch('/api/files').then((r) => r.json()).then((d) => setImageFiles((Array.isArray(d) ? d : []).filter((f) => f.category === 'image'))).catch(() => {})
  }, [token, tab])

  if (!mounted) return null
  if (!token) return <LoginGate onAuthed={saveToken} />

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-neutral-100">
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-10">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <Link href="/" className="inline-flex items-center gap-1.5 text-[12px] text-neutral-400 hover:text-white transition"><ArrowLeft className="h-3.5 w-3.5" /> Back to site</Link>
            <h1 className="mt-3 font-serif text-4xl md:text-5xl tracking-tight">Admin</h1>
            <p className="mt-2 text-[14px] text-neutral-400">Edit every element on the site, upload project files, and manage what recruiters see.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-neutral-500">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Storage: Supabase
            </div>
            <button onClick={clearToken} className="inline-flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-full border border-white/10 hover:bg-white/5 transition"><LogOut className="h-3.5 w-3.5" /> Sign out</button>
          </div>
        </div>

        <div className="mt-8 inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.03] border border-white/5">
          <button onClick={() => setTab('content')} className={`px-4 py-1.5 rounded-full text-[13px] transition ${tab === 'content' ? 'bg-amber-400 text-neutral-900' : 'text-neutral-300 hover:text-white'}`}>Content</button>
          <button onClick={() => setTab('files')} className={`px-4 py-1.5 rounded-full text-[13px] transition ${tab === 'files' ? 'bg-amber-400 text-neutral-900' : 'text-neutral-300 hover:text-white'}`}>Files</button>
        </div>

        <div className="mt-8">
          {tab === 'content' && <ContentTab token={token} imageFiles={imageFiles} />}
          {tab === 'files' && <FilesTab token={token} projects={projectsForFiles} />}
        </div>
      </div>
    </div>
  )
}
