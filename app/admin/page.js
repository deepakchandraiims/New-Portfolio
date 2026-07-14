'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload, X, Trash2, File as FileIcon, Loader2, Check,
  Download, ExternalLink, Search, FolderOpen, Sparkles, ArrowLeft, Filter,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PROJECTS } from '@/lib/portfolio-data'
import { CATEGORY_META, formatBytes, previewUrl } from '@/lib/file-utils'

const ALL_PROJECTS = [{ id: '', title: '— Unassigned —' }, ...PROJECTS.map((p) => ({ id: p.id, title: p.title }))]
const CATEGORIES = ['all', 'pdf', 'excel', 'powerpoint', 'word', 'image', 'video', 'csv', 'markdown', 'python', 'sql', 'zip', 'other']

function useFiles() {
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const r = await fetch('/api/files')
      const data = await r.json()
      setFiles(Array.isArray(data) ? data : [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { refresh() }, [refresh])
  return { files, setFiles, loading, refresh }
}

function UploadDropzone({ onUploaded, defaultProjectId = '' }) {
  const [dragOver, setDragOver] = useState(false)
  const [queue, setQueue] = useState([]) // {id, file, progress, status, error, projectId}
  const [projectId, setProjectId] = useState(defaultProjectId)
  const inputRef = useRef(null)

  const projectTitle = useMemo(() => PROJECTS.find((p) => p.id === projectId)?.title || null, [projectId])

  const uploadOne = useCallback(async (item) => {
    const form = new FormData()
    form.append('file', item.file)
    if (projectId) {
      form.append('projectId', projectId)
      if (projectTitle) form.append('projectTitle', projectTitle)
    }

    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', '/api/files/upload')
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.round((e.loaded / e.total) * 100)
          setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, progress: pct } : x)))
        }
      }
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const res = JSON.parse(xhr.responseText)
            setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'done', progress: 100 } : x)))
            onUploaded?.(res.file)
          } catch (e) {
            setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'error', error: 'bad response' } : x)))
          }
        } else {
          let msg = `HTTP ${xhr.status}`
          try { msg = JSON.parse(xhr.responseText).error || msg } catch {}
          setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'error', error: msg } : x)))
        }
        resolve()
      }
      xhr.onerror = () => {
        setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'error', error: 'network error' } : x)))
        resolve()
      }
      xhr.send(form)
    })
  }, [projectId, projectTitle, onUploaded])

  const addFiles = useCallback((files) => {
    const list = Array.from(files || [])
    if (list.length === 0) return
    const items = list.map((f) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file: f,
      progress: 0,
      status: 'uploading',
    }))
    setQueue((q) => [...items, ...q])
    // upload sequentially so progress feedback stays clean
    ;(async () => {
      for (const it of items) await uploadOne(it)
    })()
  }, [uploadOne])

  const onDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    addFiles(e.dataTransfer?.files)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <label className="text-[11px] uppercase tracking-widest text-neutral-500">Attach to project</label>
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400/40 min-w-[260px]"
        >
          {ALL_PROJECTS.map((p) => (
            <option key={p.id} value={p.id} className="bg-neutral-950">{p.title}</option>
          ))}
        </select>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`relative rounded-2xl border-2 border-dashed cursor-pointer p-10 text-center transition-all ${
          dragOver ? 'border-amber-400 bg-amber-400/[0.05]' : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => addFiles(e.target.files)}
          accept=".pdf,.docx,.doc,.xlsx,.xls,.pptx,.ppt,.csv,.md,.zip,.py,.sql,.txt,image/*,video/*"
        />
        <div className="mx-auto h-12 w-12 rounded-full bg-amber-400/15 border border-amber-400/30 flex items-center justify-center">
          <Upload className="h-5 w-5 text-amber-300" />
        </div>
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
                    <div
                      className={`h-full transition-all ${
                        it.status === 'error' ? 'bg-red-500' : it.status === 'done' ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${it.progress}%` }}
                    />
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
  if (!file) return null
  const url = previewUrl(file)
  const meta = CATEGORY_META[file.category] || CATEGORY_META.other
  const isRawText = ['csv', 'markdown', 'python', 'sql', 'other'].includes(file.category) && file.size < 200 * 1024
  const [text, setText] = useState(null)

  useEffect(() => {
    setText(null)
    if (!open || !isRawText) return
    fetch(file.publicUrl).then((r) => r.text()).then(setText).catch(() => setText('(preview unavailable)'))
  }, [open, isRawText, file.publicUrl])

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-5xl bg-neutral-950 border-white/10 p-0 max-h-[92vh] overflow-hidden flex flex-col">
        <DialogHeader className="p-6 pb-3 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className={`h-10 w-10 rounded-lg bg-gradient-to-br ${meta.accent} flex items-center justify-center`}>
              <span className="font-serif text-xl text-white/70">{meta.emoji}</span>
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="font-serif text-xl tracking-tight truncate">{file.label || file.originalName}</DialogTitle>
              <div className="text-[11px] uppercase tracking-widest text-neutral-500 mt-0.5">{meta.label} · {formatBytes(file.size)}</div>
            </div>
            <a href={file.publicUrl} download target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition">
              <Download className="h-3.5 w-3.5" /> Download
            </a>
            <a href={file.publicUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition">
              <ExternalLink className="h-3.5 w-3.5" /> Open
            </a>
          </div>
        </DialogHeader>
        <div className="flex-1 min-h-0 bg-black/60">
          {file.category === 'image' && (
            <img src={file.publicUrl} alt={file.label} className="max-h-[75vh] mx-auto" />
          )}
          {file.category === 'video' && (
            <video src={file.publicUrl} controls className="w-full max-h-[75vh]" />
          )}
          {(file.category === 'pdf' || ['word', 'excel', 'powerpoint'].includes(file.category)) && (
            <iframe src={url} className="w-full h-[75vh]" title={file.label} />
          )}
          {isRawText && (
            <pre className="p-6 text-[12.5px] text-neutral-300 leading-relaxed overflow-auto max-h-[75vh] whitespace-pre-wrap font-mono bg-black/40">{text ?? 'Loading…'}</pre>
          )}
          {!['image', 'video', 'pdf', 'word', 'excel', 'powerpoint'].includes(file.category) && !isRawText && (
            <div className="p-10 text-center text-neutral-400 text-sm">
              No in-browser preview available.{' '}
              <a href={file.publicUrl} target="_blank" rel="noreferrer" className="text-amber-300 underline">Open the file</a>.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function FileCard({ f, onDelete, onOpen, onReassign }) {
  const meta = CATEGORY_META[f.category] || CATEGORY_META.other
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)

  const handleDelete = async () => {
    if (!confirm(`Delete "${f.label || f.originalName}"?`)) return
    setBusy(true)
    try {
      const res = await fetch(`/api/files/${f.id}`, { method: 'DELETE' })
      if (res.ok) onDelete(f.id)
    } finally { setBusy(false) }
  }

  return (
    <div className="group relative rounded-2xl overflow-hidden bg-neutral-950 border border-white/[0.06] hover:border-white/15 transition-all">
      <button onClick={() => onOpen(f)} className="block w-full text-left">
        <div className={`relative aspect-video overflow-hidden bg-gradient-to-br ${meta.accent}`}>
          {f.category === 'image' ? (
            <img src={f.publicUrl} alt={f.label} className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-serif text-[120px] text-white/[0.09] leading-none select-none">{meta.emoji}</span>
            </div>
          )}
          <div className="absolute top-3 left-3 glass rounded-full px-2 py-0.5 text-[10px]">{meta.label}</div>
          <div className="absolute top-3 right-3 text-[10px] text-white/60 font-mono">{formatBytes(f.size)}</div>
        </div>
        <div className="p-4">
          <div className="text-[13.5px] truncate font-medium">{f.label || f.originalName}</div>
          <div className="mt-1 text-[11px] text-neutral-500 truncate">{f.projectTitle || 'Unassigned'}</div>
        </div>
      </button>
      <div className="absolute bottom-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
        <button onClick={() => setEditing(true)} className="h-7 w-7 rounded-full bg-black/70 hover:bg-white/20 border border-white/10 flex items-center justify-center" title="Reassign">
          <FolderOpen className="h-3.5 w-3.5" />
        </button>
        <a href={f.publicUrl} target="_blank" rel="noreferrer" className="h-7 w-7 rounded-full bg-black/70 hover:bg-white/20 border border-white/10 flex items-center justify-center" title="Open">
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <button disabled={busy} onClick={handleDelete} className="h-7 w-7 rounded-full bg-black/70 hover:bg-red-500 border border-white/10 flex items-center justify-center" title="Delete">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
        </button>
      </div>

      {editing && (
        <Dialog open={editing} onOpenChange={(v) => !v && setEditing(false)}>
          <DialogContent className="max-w-md bg-neutral-950 border-white/10">
            <DialogHeader>
              <DialogTitle className="font-serif text-xl">Reassign file</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 mt-2">
              <div>
                <label className="text-[11px] uppercase tracking-widest text-neutral-500">Label</label>
                <input defaultValue={f.label || f.originalName} id="lbl" className="mt-1 w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400/40" />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-widest text-neutral-500">Project</label>
                <select defaultValue={f.projectId || ''} id="pid" className="mt-1 w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400/40">
                  {ALL_PROJECTS.map((p) => (
                    <option key={p.id} value={p.id} className="bg-neutral-950">{p.title}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setEditing(false)} className="bg-transparent border-white/10">Cancel</Button>
                <Button
                  onClick={async () => {
                    const lbl = document.getElementById('lbl').value
                    const pid = document.getElementById('pid').value
                    const pt = PROJECTS.find((p) => p.id === pid)?.title || null
                    const r = await fetch(`/api/files/${f.id}`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ label: lbl, projectId: pid || null, projectTitle: pt }),
                    })
                    if (r.ok) { onReassign(f.id, { label: lbl, projectId: pid || null, projectTitle: pt }); setEditing(false) }
                  }}
                  className="bg-amber-400 text-neutral-900 hover:bg-amber-300"
                >
                  Save
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

export default function AdminPage() {
  const { files, setFiles, loading, refresh } = useFiles()
  const [search, setSearch] = useState('')
  const [cat, setCat] = useState('all')
  const [proj, setProj] = useState('all')
  const [preview, setPreview] = useState(null)

  const filtered = useMemo(() => {
    return files.filter((f) => {
      if (cat !== 'all' && f.category !== cat) return false
      if (proj === 'unassigned' ? !!f.projectId : proj !== 'all' && f.projectId !== proj) return false
      if (search && !`${f.label} ${f.originalName} ${f.projectTitle || ''}`.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [files, cat, proj, search])

  const grouped = useMemo(() => {
    const map = new Map()
    for (const f of files) {
      const key = f.projectId || '__unassigned__'
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(f)
    }
    return map
  }, [files])

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-neutral-100">
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-10">
        {/* Top */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <Link href="/" className="inline-flex items-center gap-1.5 text-[12px] text-neutral-400 hover:text-white transition">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to site
            </Link>
            <h1 className="mt-3 font-serif text-4xl md:text-5xl tracking-tight">Admin · Files</h1>
            <p className="mt-2 text-[14px] text-neutral-400">
              Upload project artefacts. Attach them to case studies. Recruiters will see them under <span className="text-amber-300">Documents & Downloads</span> in each project.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-neutral-500">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Storage: Supabase · Bucket: portfolio-files
          </div>
        </div>

        {/* Upload */}
        <div className="mt-10 p-6 rounded-2xl bg-white/[0.02] border border-white/5">
          <UploadDropzone
            onUploaded={(f) => setFiles((prev) => [f, ...prev])}
          />
        </div>

        {/* Filters */}
        <div className="mt-10 flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[260px] max-w-md">
            <Search className="h-4 w-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search files…"
              className="w-full bg-white/[0.03] border border-white/10 rounded-full pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-amber-400/40"
            />
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="bg-white/[0.03] border border-white/10 rounded-full px-4 py-2 text-sm focus:outline-none">
            {CATEGORIES.map((c) => (
              <option key={c} value={c} className="bg-neutral-950">{c === 'all' ? 'All types' : (CATEGORY_META[c]?.label || c)}</option>
            ))}
          </select>
          <select value={proj} onChange={(e) => setProj(e.target.value)} className="bg-white/[0.03] border border-white/10 rounded-full px-4 py-2 text-sm focus:outline-none">
            <option value="all" className="bg-neutral-950">All projects</option>
            <option value="unassigned" className="bg-neutral-950">— Unassigned —</option>
            {PROJECTS.map((p) => (
              <option key={p.id} value={p.id} className="bg-neutral-950">{p.title}</option>
            ))}
          </select>
          <button onClick={refresh} className="text-[12px] text-neutral-400 hover:text-white transition px-3 py-2 rounded-full border border-white/10 hover:bg-white/5">
            Refresh
          </button>
          <div className="ml-auto text-[12px] text-neutral-500">
            {loading ? 'Loading…' : `${filtered.length} of ${files.length} files`}
          </div>
        </div>

        {/* Grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map((f) => (
            <FileCard
              key={f.id}
              f={f}
              onDelete={(id) => setFiles((prev) => prev.filter((x) => x.id !== id))}
              onOpen={setPreview}
              onReassign={(id, patch) => setFiles((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)))}
            />
          ))}
        </div>

        {!loading && filtered.length === 0 && (
          <div className="mt-10 p-16 rounded-2xl border border-dashed border-white/10 text-center text-neutral-400">
            <FolderOpen className="h-8 w-8 mx-auto text-neutral-500" />
            <div className="mt-3 font-serif text-xl">No files yet</div>
            <div className="text-[13px] mt-1">Drop your first PDF, deck or model above.</div>
          </div>
        )}
      </div>

      <FilePreviewDialog file={preview} open={!!preview} onClose={() => setPreview(null)} />
    </div>
  )
}
