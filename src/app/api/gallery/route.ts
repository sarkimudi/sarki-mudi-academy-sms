import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  listGallery,
  upsertGalleryItem,
  deleteGalleryItem,
  clearAllGallery,
  galleryBackend,
} from '@/lib/gallery-store';
import { isCloudinaryConfigured, cloudinaryConfig } from '@/lib/cloudinary';

const WRITE_ROLES = ['super_admin', 'school_admin'];
const MAX_ITEMS = 12;
const MAX_DATA_URL = 280_000;

export async function GET() {
  try {
    const items = await listGallery();
    return NextResponse.json({
      items,
      backend: galleryBackend(),
      cloudinary: isCloudinaryConfigured(),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ items: [], error: 'Failed to load' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!WRITE_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Only Super Admin or Admin can update gallery' }, { status: 403 });
  }

  const contentType = req.headers.get('content-type') || '';

  try {
    if (contentType.includes('application/json')) {
      const body = await req.json();
      if (body.action === 'clear') {
        const result = await clearAllGallery();
        return NextResponse.json({ success: true, ...result, mode: 'icons' });
      }
      if (body.action === 'meta' && body.id) {
        const existing = (await listGallery()).find((x) => x.id === body.id);
        if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
        const updated = await upsertGalleryItem({
          ...existing,
          title: body.title ?? existing.title,
          caption: body.caption ?? existing.caption,
          order: body.order != null ? Number(body.order) : existing.order,
        });
        return NextResponse.json({ success: true, item: updated });
      }
      if (body.action === 'add' && body.url && body.title) {
        const items = await listGallery();
        if (items.length >= MAX_ITEMS) {
          return NextResponse.json({ error: `Maximum ${MAX_ITEMS} gallery photos` }, { status: 400 });
        }
        const url = String(body.url);
        if (!url.startsWith('data:image/') && !url.startsWith('https://')) {
          return NextResponse.json({ error: 'Invalid image URL' }, { status: 400 });
        }
        if (url.startsWith('data:image/') && url.length > MAX_DATA_URL) {
          return NextResponse.json({ error: 'Image too large. Compress under ~200KB.' }, { status: 400 });
        }
        const id = `g-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const item = await upsertGalleryItem({
          id,
          title: String(body.title).slice(0, 80),
          caption: body.caption ? String(body.caption).slice(0, 120) : '',
          url,
          order: items.length,
          updatedAt: new Date().toISOString(),
        });
        return NextResponse.json({ success: true, item, provider: url.startsWith('https://') ? 'url' : 'demo' });
      }
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }

    const form = await req.formData();
    const file = form.get('file') as File | null;
    const title = String(form.get('title') || 'School life').trim().slice(0, 80);
    const caption = String(form.get('caption') || '').trim().slice(0, 120);
    const replaceId = String(form.get('id') || '').trim();

    if (!file) return NextResponse.json({ error: 'file required' }, { status: 400 });
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File must be 5 MB or less' }, { status: 400 });
    }
    const type = file.type || '';
    if (!type.startsWith('image/')) {
      return NextResponse.json({ error: 'Only image files allowed' }, { status: 400 });
    }

    const items = await listGallery();
    if (!replaceId && items.length >= MAX_ITEMS) {
      return NextResponse.json({ error: `Maximum ${MAX_ITEMS} gallery photos` }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let url = '';
    let provider = 'demo';

    if (isCloudinaryConfigured()) {
      try {
        const { cloudName, apiKey, apiSecret } = cloudinaryConfig();
        const folder = process.env.CLOUDINARY_GALLERY_FOLDER || 'sarki-mudi-academy/gallery';
        const timestamp = Math.floor(Date.now() / 1000);
        const publicId = `${folder}/${replaceId || `g-${timestamp}`}`;
        const crypto = await import('crypto');
        const toSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
        const signature = crypto.createHash('sha1').update(toSign).digest('hex');

        const body = new FormData();
        body.append('file', new Blob([buffer], { type }), file.name || 'gallery.jpg');
        body.append('api_key', apiKey);
        body.append('timestamp', String(timestamp));
        body.append('signature', signature);
        body.append('folder', folder);
        body.append('public_id', publicId);

        const up = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: 'POST',
          body,
        });
        const json = await up.json();
        if (!up.ok) {
          return NextResponse.json({ error: json.error?.message || 'Cloudinary upload failed' }, { status: 502 });
        }
        url = `https://res.cloudinary.com/${cloudName}/image/upload/c_fill,w_800,h_600,q_auto:eco,f_auto/v${json.version}/${json.public_id}`;
        provider = 'cloudinary';
      } catch (e) {
        console.error(e);
        return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
      }
    } else {
      if (buffer.length > 200_000) {
        return NextResponse.json(
          { error: 'Image too large for demo storage (max ~200KB). Compress the photo or enable Cloudinary.' },
          { status: 400 }
        );
      }
      url = `data:${type};base64,${buffer.toString('base64')}`;
      provider = 'demo';
    }

    const id = replaceId || `g-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const existing = replaceId ? items.find((x) => x.id === replaceId) : undefined;
    const item = await upsertGalleryItem({
      id,
      title: title || existing?.title || 'School life',
      caption: caption || existing?.caption || '',
      url,
      order: existing?.order ?? items.length,
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, item, provider });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!WRITE_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  await deleteGalleryItem(id);
  return NextResponse.json({ success: true });
}
