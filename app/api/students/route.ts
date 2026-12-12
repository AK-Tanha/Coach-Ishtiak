import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-server';
import { requireAuth } from '@/lib/auth';

function parseCourseFee(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : parseFloat(String(value).replace(/[^0-9.]/g, ''));
  return Number.isNaN(parsed) || parsed < 0 ? null : parsed;
}

export async function GET(request: NextRequest) {
  const user = requireAuth(request);
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  const { data, error } = await getSupabaseAdmin()
    .from('students')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, data });
}

export async function POST(request: NextRequest) {
  const user = requireAuth(request);
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json();
    const { name, email, phone, course, courseFee, course_fee, status, image } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, error: 'Name and phone are required' },
        { status: 400 }
      );
    }

    const rawFee = courseFee ?? course_fee;
    const parsedFee = parseCourseFee(rawFee);
    if (rawFee !== undefined && rawFee !== null && rawFee !== '' && parsedFee === null) {
      return NextResponse.json(
        { success: false, error: 'Invalid course fee' },
        { status: 400 }
      );
    }

    const newStudent = {
      id: 'st-' + Date.now().toString(36),
      name,
      email: email || 'N/A',
      phone,
      course: course || '3 Months Course',
      course_fee: parsedFee,
      status: status || 'Pending',
      enrolled_date: new Date().toISOString().split('T')[0],
      image: image || '',
    };

    let { data, error } = await getSupabaseAdmin()
      .from('students')
      .insert(newStudent)
      .select()
      .single();

    // Still works before scripts/04-course-fee.sql has been run.
    if (error && /course_fee/.test(error.message)) {
      const { course_fee: _omit, ...withoutFee } = newStudent;
      ({ data, error } = await getSupabaseAdmin()
        .from('students')
        .insert(withoutFee)
        .select()
        .single());
    }

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request' }, { status: 400 });
  }
}
