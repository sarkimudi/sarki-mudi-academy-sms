import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { photoStore } from '@/lib/photo-store';
import { isCloudinaryConfigured, cloudinaryConfig, profileImageUrl } from '@/lib/cloudinary';

const WRITE_ROLES = ['super_admin', 'school_admin', 'staff_admin', 'teacher', 'proprietor'];

function canWritePhoto(session: { userId: string; role: string }, personKey: string): boolean {
  const key = personKey.toUpperCase();
  const self = session.userId.toUpperCase();
  if (key === self) return true; // anyone may set their own photo
  return WRITE_ROLES.includes(session.role);
}

/** GET ?key=SMA or ?all=1 */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  if (searchParams.get('all') === '1') {
    return NextResponse.json({ photos: photoStore.all(), cloudinary: isCloudinaryConfigured() });
  }
  const key = searchParams.get('key');
  if (!key) return NextResponse.json({ error: 'key required' }, { status: 400 });
  return NextResponse.json({
    key,
    url: photoStore.get(key.toUpperCase()),
    cloudinary: isCloudinaryConfigured(),
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const contentType = req.headers.get('content-type') || '';

  // —— JSON: { personKey, photoUrl } (data URL from profile page) ——
  if (contentType.includes('application/json')) {
    const body = await req.json();
    const personKey = String(body.personKey || body.userId || session.userId).trim().toUpperCase();
    const photoUrl = body.photoUrl as string | undefined;
    if (!photoUrl || !photoUrl.startsWith('data:image/')) {
      return NextResponse.json({ error: 'photoUrl data image required' }, { status: 400 });
    }
    if (!canWritePhoto(session, personKey)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    // Cap ~250KB data URL for demo memory
    if (photoUrl.length > 350_000) {
      return NextResponse.json({ error: 'Image too large. Use a smaller photo (under ~200KB).' }, { status: 400 });
    }
    photoStore.set(personKey, photoUrl);
    return NextResponse.json({ success: true, url: photoUrl, provider: 'demo', key: personKey });
  }

  // —— Multipart file upload ——
  const form = await req.formData();
  const file = form.get('file') as File | null;
  const personKey = String(form.get('personKey') || session.userId).trim().toUpperCase();
  if (!file || !personKey) {
    return NextResponse.json({ error: 'file and personKey required' }, { status: 400 });
  }
  if (!canWritePhoto(session, personKey)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'File must be 5 MB or less' }, { status: 400 });
  }
  const type = file.type || '';
  if (!type.startsWith('image/')) {
    return NextResponse.json({ error: 'Only image files allowed' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (isCloudinaryConfigured()) {
    try {
      const { cloudName, apiKey, apiSecret, folder } = cloudinaryConfig();
      const timestamp = Math.floor(Date.now() / 1000);
      const publicId = `${folder}/${personKey.replace(/\//g, '_')}`;
      const crypto = await import('crypto');
      const toSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto.createHash('sha1').update(toSign).digest('hex');

      const body = new FormData();
      body.append('file', new Blob([buffer], { type }), file.name || 'photo.jpg');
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
      const url = profileImageUrl(json.public_id, json.version);
      photoStore.set(personKey, url);
      return NextResponse.json({ success: true, url, provider: 'cloudinary', key: personKey });
    } catch (e) {
      console.error(e);
      return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
    }
  }

  if (buffer.length > 200_000) {
    return NextResponse.json(
      { error: 'Image too large for demo mode (max ~200KB). Use a smaller photo.' },
      { status: 400 }
    );
  }
  const b64 = `data:${type};base64,${buffer.toString('base64')}`;
  photoStore.set(personKey, b64);
  return NextResponse.json({
    success: true,
    url: b64,
    provider: 'demo',
    key: personKey,
  });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const key = (searchParams.get('key') || session.userId).toUpperCase();
  if (!canWritePhoto(session, key)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  photoStore.remove(key);
  return NextResponse.json({ success: true });
}
