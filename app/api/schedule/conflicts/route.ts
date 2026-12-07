import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { FixedEvent } from '@/lib/types';
import { detectAllScheduleConflicts } from '@/lib/schedule/conflicts';

export async function GET(req: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const dayParam = searchParams.get('day');
    const dateParam = searchParams.get('date') || new Date().toISOString().split('T')[0];

    // 1. Fetch fixed classes (check fixed_classes first, then fixed_events)
    let fixedData: any[] = [];
    let { data: classesData, error: classesErr } = await supabase
      .from('fixed_classes')
      .select('*')
      .eq('user_id', user.id);

    if (classesErr && classesErr.code === '42P01') {
      const { data: legacyData } = await supabase
        .from('fixed_events')
        .select('*')
        .eq('user_id', user.id);
      fixedData = legacyData || [];
    } else {
      fixedData = classesData || [];
    }

    const events: FixedEvent[] = fixedData.map((row) => ({
      id: row.id,
      userId: row.user_id,
      title: row.title,
      dayOfWeek: row.day_of_week,
      startTime: row.start_time,
      endTime: row.end_time,
      location: row.location,
      color: row.color,
      category: row.category,
      createdAt: row.created_at,
    }));

    // 2. Fetch deadlines (check deadlines first, then todos)
    let deadlinesData: any[] = [];
    let { data: dData, error: dErr } = await supabase
      .from('deadlines')
      .select('*')
      .eq('user_id', user.id)
      .neq('status', 'done');

    if (dErr && dErr.code === '42P01') {
      const { data: legacyTodos } = await supabase
        .from('todos')
        .select('*')
        .eq('user_id', user.id)
        .eq('completed', false);
      deadlinesData = legacyTodos || [];
    } else {
      deadlinesData = dData || [];
    }

    const deadlines = deadlinesData.map((r) => ({
      id: r.id,
      title: r.title,
      dueDate: r.due_date,
      dueTime: r.due_time,
      priority: r.priority,
      status: r.status,
      completed: r.completed || r.status === 'done',
      estimatedDuration: r.estimated_duration,
    }));

    const conflicts = detectAllScheduleConflicts(events, deadlines, dateParam);

    return NextResponse.json({
      hasConflicts: conflicts.length > 0,
      conflicts,
      totalEvents: events.length,
      totalDeadlines: deadlines.length,
    });
  } catch (error: any) {
    console.error('Error checking schedule conflicts:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
