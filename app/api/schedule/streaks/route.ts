import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { computeStreaks } from '@/lib/schedule/streaks';

export async function GET(req: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const streakData = await computeStreaks(supabase, user.id);

    return NextResponse.json({
      success: true,
      ...streakData,
    });
  } catch (error: any) {
    console.error('Error fetching streaks:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
