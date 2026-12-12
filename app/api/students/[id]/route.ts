import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-server';
import { requireAuth } from '@/lib/auth';

function parseCourseFee(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : parseFloat(String(value).replace(/[^0-9.]/g, ''));
  return Number.isNaN(parsed) || parsed < 0 ? null : parsed;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = requireAuth(request);
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;

  const { data, error } = await getSupabaseAdmin()
    .from('students')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, data });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = requireAuth(request);
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;

  try {
    const body = await request.json();
    const { name, email, phone, course, courseFee, course_fee, status, image } = body;

    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (phone !== undefined) updates.phone = phone;
    if (course !== undefined) updates.course = course;
    if (courseFee !== undefined || course_fee !== undefined) {
      updates.course_fee = parseCourseFee(courseFee ?? course_fee);
    }
    if (status !== undefined) updates.status = status;
    if (image !== undefined) updates.image = image;

    let { data, error } = await getSupabaseAdmin()
      .from('students')
      .update(updates as never)
      .eq('id', id)
      .select()
      .single();

    // Still works before scripts/04-course-fee.sql has been run.
    if (error && /course_fee/.test(error.message)) {
      const { course_fee: _omit, ...withoutFee } = updates;
      ({ data, error } = await getSupabaseAdmin()
        .from('students')
        .update(withoutFee as never)
        .eq('id', id)
        .select()
        .single());
    }

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request' }, { status: 400 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = requireAuth(_request);
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;

  const { error } = await getSupabaseAdmin()
    .from('students')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
