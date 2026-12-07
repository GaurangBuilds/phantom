import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { action, channel_id, payload, to_user_id } = await req.json()
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!
    )

    if (action === 'signal') {
      // Broadcast WebRTC signal to specific user or channel
      const channel = supabase.channel(`webrtc:${channel_id}`)

      if (to_user_id) {
        // Send to specific user
        await channel.send({
          type: 'broadcast',
          event: 'signal',
          payload: { ...payload, from_user_id: payload.from_user_id }
        })
      } else {
        // Broadcast to all in channel
        await channel.send({
          type: 'broadcast',
          event: 'signal',
          payload
        })
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (action === 'join') {
      // User joining voice channel
      const channel = supabase.channel(`webrtc:${channel_id}`)
      await channel.send({
        type: 'broadcast',
        event: 'user-joined',
        payload: { user_id: payload.user_id, username: payload.username }
      })

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (action === 'leave') {
      // User leaving voice channel
      const channel = supabase.channel(`webrtc:${channel_id}`)
      await channel.send({
        type: 'broadcast',
        event: 'user-left',
        payload: { user_id: payload.user_id }
      })

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})