import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser()
  return { data, error }
}

export async function getTodayStats() {
  const today = new Date().toISOString().split("T")[0]
  const { data, error } = await supabase
    .from("pipeline_logs")
    .select("*")
    .eq("run_date", today)
    .order("created_at", { ascending: false })
    .limit(1)
  return { data, error }
}

export async function getFlaggedArticles() {
  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .gte("relevance_score", 60)
    .lte("relevance_score", 79)
    .eq("status", "flagged")
    .order("relevance_score", { ascending: false })
  return { data, error }
}