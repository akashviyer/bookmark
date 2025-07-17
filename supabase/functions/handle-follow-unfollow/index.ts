// supabase/functions/handle-follow-unfollow.ts
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  const { target_user_id } = await req.json()

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
  )

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
  }

  const currentUserId = user.id

  if (target_user_id === currentUserId) {
    return new Response(JSON.stringify({ error: 'Cannot follow yourself' }), { status: 400 })
  }

  const { data: existingFollow } = await supabase
    .from('followers')
    .select('*')
    .eq('follower', currentUserId)
    .eq('followeee', target_user_id)
    .maybeSingle()

  if (existingFollow) {
    const { error: unfollowError } = await supabase
      .from('followers')
      .delete()
      .eq('follower', currentUserId)
      .eq('followee', target_user_id)

    if (unfollowError) {
      return new Response(JSON.stringify({ error: 'Failed to unfollow' }), { status: 500 })
    }

    return new Response(JSON.stringify({ status: 'unfollowed' }), { status: 200 })
  } else {
    const { error: followError } = await supabase.from('followers').insert({
      follower: currentUserId,
      followee: target_user_id,
    })

    if (followError) {
      return new Response(JSON.stringify({ error: 'Failed to follow' }), { status: 500 })
    }

    return new Response(JSON.stringify({ status: 'followed' }), { status: 200 })
  }
})
