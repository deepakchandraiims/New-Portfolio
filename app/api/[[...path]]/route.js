import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'
import { getSupabase, ensureBucket, BUCKET, categoryFromMime, slugifyName } from '@/lib/supabase'
import { SEED_CONTENT } from '@/lib/portfolio-data'

export const runtime = 'nodejs'

let client
let db

async function connectToMongo() {
  if (!client) {
    client = new MongoClient(process.env.MONGO_URL)
    await client.connect()
    db = client.db(process.env.DB_NAME)
  }
  return db
}

function handleCORS(response) {
  response.headers.set('Access-Control-Allow-Origin', process.env.CORS_ORIGINS || '*')
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH')
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-token')
  response.headers.set('Access-Control-Allow-Credentials', 'true')
  return response
}

function requireAdmin(request) {
  const token = request.headers.get('x-admin-token')
  const expected = process.env.ADMIN_PASSWORD
  if (!expected) return true // no password set = open (dev)
  if (token && token === expected) return true
  return false
}

export async function OPTIONS() {
  return handleCORS(new NextResponse(null, { status: 200 }))
}

async function handleRoute(request, { params }) {
  const { path = [] } = await params
  const route = `/${path.join('/')}`
  const method = request.method

  try {
    const db = await connectToMongo()

    // Health
    if ((route === '/' || route === '/root') && method === 'GET') {
      return handleCORS(NextResponse.json({ message: 'Portfolio API online', ts: Date.now() }))
    }

    // ---------------- Contact ----------------
    if (route === '/contact' && method === 'POST') {
      const body = await request.json()
      if (!body.email || !body.message) {
        return handleCORS(NextResponse.json({ error: 'email and message are required' }, { status: 400 }))
      }
      const record = {
        id: uuidv4(),
        name: body.name || '',
        email: body.email,
        company: body.company || '',
        role: body.role || '',
        message: body.message,
        recruiterMode: !!body.recruiterMode,
        createdAt: new Date(),
      }
      await db.collection('contact_requests').insertOne(record)
      const { _id, ...safe } = record
      return handleCORS(NextResponse.json({ ok: true, request: safe }))
    }
    if (route === '/contact' && method === 'GET') {
      const docs = await db.collection('contact_requests').find({}).sort({ createdAt: -1 }).limit(100).toArray()
      return handleCORS(NextResponse.json(docs.map(({ _id, ...r }) => r)))
    }

    // ---------------- Files ----------------

    // POST /api/files/upload  — multipart, single or multi file
    if (route === '/files/upload' && method === 'POST') {
      if (!requireAdmin(request)) return handleCORS(NextResponse.json({ error: 'unauthorized' }, { status: 401 }))
      await ensureBucket()
      const supabase = getSupabase()

      const form = await request.formData()
      const file = form.get('file')
      const projectId = form.get('projectId') || null
      const projectTitle = form.get('projectTitle') || null
      const label = form.get('label') || null

      if (!file || typeof file === 'string') {
        return handleCORS(NextResponse.json({ error: 'file is required' }, { status: 400 }))
      }

      const originalName = file.name || 'upload.bin'
      const mimeType = file.type || 'application/octet-stream'
      const size = file.size || 0

      if (size > 50 * 1024 * 1024) {
        return handleCORS(NextResponse.json({ error: 'file exceeds 50MB' }, { status: 413 }))
      }

      const arrayBuf = await file.arrayBuffer()
      const buffer = Buffer.from(arrayBuf)

      const id = uuidv4()
      const safeName = slugifyName(originalName)
      const key = `${projectId || 'unassigned'}/${Date.now()}-${id.slice(0, 8)}-${safeName}`

      const { error: upErr } = await supabase.storage.from(BUCKET).upload(key, buffer, {
        contentType: mimeType,
        upsert: false,
      })
      if (upErr) {
        console.error('Supabase upload error:', upErr)
        return handleCORS(NextResponse.json({ error: 'storage upload failed', detail: upErr.message }, { status: 502 }))
      }

      const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(key)
      const publicUrl = pub?.publicUrl
      const category = categoryFromMime(mimeType, originalName)

      const record = {
        id,
        originalName,
        label: label || originalName,
        mimeType,
        size,
        category,
        storageKey: key,
        publicUrl,
        projectId: projectId || null,
        projectTitle: projectTitle || null,
        createdAt: new Date(),
      }

      await db.collection('files').insertOne(record)
      const { _id, ...safe } = record
      return handleCORS(NextResponse.json({ ok: true, file: safe }, { status: 201 }))
    }

    // GET /api/files  — list, optional ?projectId=
    if (route === '/files' && method === 'GET') {
      const url = new URL(request.url)
      const projectId = url.searchParams.get('projectId')
      const query = projectId ? { projectId } : {}
      const docs = await db.collection('files').find(query).sort({ createdAt: -1 }).limit(500).toArray()
      return handleCORS(NextResponse.json(docs.map(({ _id, ...r }) => r)))
    }

    // DELETE /api/files/:id
    if (route.startsWith('/files/') && method === 'DELETE') {
      if (!requireAdmin(request)) return handleCORS(NextResponse.json({ error: 'unauthorized' }, { status: 401 }))
      const id = route.replace('/files/', '')
      const doc = await db.collection('files').findOne({ id })
      if (!doc) return handleCORS(NextResponse.json({ error: 'not found' }, { status: 404 }))

      const supabase = getSupabase()
      const { error: rmErr } = await supabase.storage.from(BUCKET).remove([doc.storageKey])
      if (rmErr) console.error('Supabase delete error:', rmErr)

      await db.collection('files').deleteOne({ id })
      return handleCORS(NextResponse.json({ ok: true }))
    }

    // PATCH /api/files/:id  — attach/rename
    if (route.startsWith('/files/') && method === 'PATCH') {
      if (!requireAdmin(request)) return handleCORS(NextResponse.json({ error: 'unauthorized' }, { status: 401 }))
      const id = route.replace('/files/', '')
      const body = await request.json()
      const update = {}
      if (body.projectId !== undefined) update.projectId = body.projectId || null
      if (body.projectTitle !== undefined) update.projectTitle = body.projectTitle || null
      if (body.label !== undefined) update.label = body.label
      const res = await db.collection('files').findOneAndUpdate(
        { id },
        { $set: update },
        { returnDocument: 'after' }
      )
      if (!res || !res.value) return handleCORS(NextResponse.json({ error: 'not found' }, { status: 404 }))
      const { _id, ...safe } = res.value
      return handleCORS(NextResponse.json({ ok: true, file: safe }))
    }

    // ---------------- Admin auth ----------------
    if (route === '/admin/login' && method === 'POST') {
      const body = await request.json()
      const expected = process.env.ADMIN_PASSWORD
      if (!expected || body?.password === expected) {
        return handleCORS(NextResponse.json({ ok: true, token: expected || 'open' }))
      }
      return handleCORS(NextResponse.json({ error: 'invalid password' }, { status: 401 }))
    }

    // ---------------- Site content (whole-site CMS) ----------------
    if (route === '/content' && method === 'GET') {
      let doc = await db.collection('site_content').findOne({ id: 'main' })
      if (!doc) {
        doc = { id: 'main', content: SEED_CONTENT, updatedAt: new Date() }
        await db.collection('site_content').insertOne(doc)
      }
      return handleCORS(NextResponse.json(doc.content))
    }

    if (route === '/content' && method === 'PUT') {
      if (!requireAdmin(request)) return handleCORS(NextResponse.json({ error: 'unauthorized' }, { status: 401 }))
      const body = await request.json()
      if (!body || typeof body !== 'object') return handleCORS(NextResponse.json({ error: 'invalid payload' }, { status: 400 }))
      // Minimal shape validation
      const shape = ['owner', 'chapters', 'categories', 'projects', 'skills', 'experience']
      for (const k of shape) if (!(k in body)) return handleCORS(NextResponse.json({ error: `missing key: ${k}` }, { status: 400 }))
      await db.collection('site_content').updateOne(
        { id: 'main' },
        { $set: { id: 'main', content: body, updatedAt: new Date() } },
        { upsert: true }
      )
      return handleCORS(NextResponse.json({ ok: true, updatedAt: new Date() }))
    }

    if (route === '/content/reset' && method === 'POST') {
      if (!requireAdmin(request)) return handleCORS(NextResponse.json({ error: 'unauthorized' }, { status: 401 }))
      await db.collection('site_content').updateOne(
        { id: 'main' },
        { $set: { id: 'main', content: SEED_CONTENT, updatedAt: new Date() } },
        { upsert: true }
      )
      return handleCORS(NextResponse.json({ ok: true, content: SEED_CONTENT }))
    }

    return handleCORS(NextResponse.json({ error: `Route ${route} not found` }, { status: 404 }))
  } catch (error) {
    console.error('API Error:', error)
    return handleCORS(NextResponse.json({ error: 'Internal server error', detail: String(error?.message || error) }, { status: 500 }))
  }
}

export const GET = handleRoute
export const POST = handleRoute
export const PUT = handleRoute
export const DELETE = handleRoute
export const PATCH = handleRoute
