import React, { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [flaggedArticles, setFlaggedArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedArticles, setSelectedArticles] = useState(new Set());
  const [filter, setFilter] = useState("flagged"); // flagged, approved, rejected
  const [sortBy, setSortBy] = useState("score"); // score, source, paper

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  async function fetchData() {
    try {
      setLoading(true);

      // Get today's stats
      const today = new Date().toISOString().split("T")[0];
      const { data: logs } = await supabase
        .from("pipeline_logs")
        .select("*")
        .eq("run_date", today)
        .order("created_at", { ascending: false })
        .limit(1);

      if (logs?.[0]) {
        setStats(logs[0]);
      }

      // Get flagged articles
      const { data: articles } = await supabase
        .from("articles")
        .select("*")
        .gte("relevance_score", 60)
        .lte("relevance_score", 79)
        .eq("status", "flagged")
        .order("relevance_score", { ascending: false });

      setFlaggedArticles(articles || []);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  }

  async function updateArticleStatus(articleId, newStatus) {
    try {
      await supabase
        .from("articles")
        .update({ status: newStatus, admin_reviewed_at: new Date().toISOString() })
        .eq("id", articleId);

      setFlaggedArticles(flaggedArticles.filter((a) => a.id !== articleId));
      setSelectedArticles((prev) => {
        const next = new Set(prev);
        next.delete(articleId);
        return next;
      });
    } catch (err) {
      console.error("Error updating article:", err);
    }
  }

  async function bulkAction(action) {
    if (selectedArticles.size === 0) return;

    const newStatus = action === "approve" ? "approved" : "rejected";
    const ids = Array.from(selectedArticles);

    try {
      await Promise.all(
        ids.map((id) =>
          supabase
            .from("articles")
            .update({
              status: newStatus,
              admin_reviewed_at: new Date().toISOString(),
            })
            .eq("id", id)
        )
      );

      setFlaggedArticles(
        flaggedArticles.filter((a) => !selectedArticles.has(a.id))
      );
      setSelectedArticles(new Set());
    } catch (err) {
      console.error("Error bulk updating:", err);
    }
  }

  const sortedArticles = [...flaggedArticles].sort((a, b) => {
    if (sortBy === "score") return b.relevance_score - a.relevance_score;
    if (sortBy === "source") return a.source.localeCompare(b.source);
    if (sortBy === "paper") return (a.gs_paper || "").localeCompare(b.gs_paper || "");
    return 0;
  });

  return (
    <div style={{ fontFamily: "'EB Garamond', serif", background: "linear-gradient(135deg, #f5f2ee 0%, #faf8f3 100%)" }}>
      {/* Header */}
      <div style={{ background: "#800000", color: "#f5f2ee", padding: "2rem", textAlign: "center" }}>
        <h1 style={{ margin: "0 0 0.5rem 0", fontSize: "2.5rem", fontFamily: "'Playfair Display', serif", fontWeight: "700" }}>
          Civil Mitr
        </h1>
        <p style={{ margin: "0", fontSize: "0.95rem", opacity: "0.9" }}>Admin Dashboard • Content Review</p>
      </div>

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "2rem 1.5rem" }}>
        {/* Stats Cards */}
        {stats && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
            {[
              { label: "Fetched Today", value: stats.articles_fetched || 0, color: "#9370db" },
              { label: "Scored", value: stats.articles_scored || 0, color: "#20b2aa" },
              { label: "Auto-Approved", value: stats.articles_auto_approved || 0, color: "#228b22" },
              { label: "Flagged", value: stats.articles_flagged || 0, color: "#dc143c" },
              { label: "Cost", value: `₹${stats.estimated_cost_inr || 0}`, color: "#ff8c00" },
            ].map((stat) => (
              <div
                key={stat.label}
                style={{
                  background: "#fff",
                  border: "1px solid #d4a5a5",
                  borderRadius: "8px",
                  padding: "1.25rem",
                  textAlign: "center",
                }}
              >
                <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.85rem", color: "#666", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  {stat.label}
                </p>
                <p style={{ margin: "0", fontSize: "2rem", fontWeight: "700", color: stat.color, fontFamily: "'DM Mono', monospace" }}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Controls */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", gap: "1rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              onClick={() => setSortBy("score")}
              style={{
                padding: "0.5rem 1rem",
                background: sortBy === "score" ? "#800000" : "#fff",
                color: sortBy === "score" ? "#f5f2ee" : "#333",
                border: "1px solid #d4a5a5",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "0.9rem",
              }}
            >
              Sort by Score
            </button>
            <button
              onClick={() => setSortBy("source")}
              style={{
                padding: "0.5rem 1rem",
                background: sortBy === "source" ? "#800000" : "#fff",
                color: sortBy === "source" ? "#f5f2ee" : "#333",
                border: "1px solid #d4a5a5",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "0.9rem",
              }}
            >
              Sort by Source
            </button>
          </div>

          {selectedArticles.size > 0 && (
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                onClick={() => bulkAction("approve")}
                style={{
                  padding: "0.5rem 1rem",
                  background: "#228b22",
                  color: "#fff",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "0.9rem",
                  fontWeight: "600",
                }}
              >
                ✓ Approve {selectedArticles.size}
              </button>
              <button
                onClick={() => bulkAction("reject")}
                style={{
                  padding: "0.5rem 1rem",
                  background: "#dc143c",
                  color: "#fff",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "0.9rem",
                  fontWeight: "600",
                }}
              >
                ✗ Reject {selectedArticles.size}
              </button>
            </div>
          )}

          <button
            onClick={fetchData}
            style={{
              padding: "0.5rem 1rem",
              background: "#800000",
              color: "#f5f2ee",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "0.9rem",
              fontWeight: "600",
            }}
          >
            🔄 Refresh
          </button>
        </div>

        {/* Articles List */}
        {loading ? (
          <div style={{ textAlign: "center", padding: "2rem", color: "#666" }}>
            Loading articles...
          </div>
        ) : sortedArticles.length === 0 ? (
          <div style={{ background: "#fff", border: "1px solid #d4a5a5", borderRadius: "8px", padding: "2rem", textAlign: "center", color: "#666" }}>
            No flagged articles to review
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {sortedArticles.map((article) => (
              <div
                key={article.id}
                style={{
                  background: "#fff",
                  border: "1px solid #d4a5a5",
                  borderRadius: "8px",
                  padding: "1.25rem",
                  display: "flex",
                  gap: "1rem",
                  alignItems: "flex-start",
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedArticles.has(article.id)}
                  onChange={(e) => {
                    const newSelected = new Set(selectedArticles);
                    if (e.target.checked) {
                      newSelected.add(article.id);
                    } else {
                      newSelected.delete(article.id);
                    }
                    setSelectedArticles(newSelected);
                  }}
                  style={{ marginTop: "4px", cursor: "pointer" }}
                />

                <div style={{ flex: "1" }}>
                  <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem", flexWrap: "wrap" }}>
                    <span
                      style={{
                        background: "#800000",
                        color: "#f5f2ee",
                        padding: "0.25rem 0.75rem",
                        borderRadius: "4px",
                        fontSize: "0.75rem",
                        fontWeight: "600",
                        fontFamily: "'DM Mono', monospace",
                      }}
                    >
                      {article.gs_paper || "GS?"}
                    </span>
                    <span
                      style={{
                        background: "#20b2aa",
                        color: "#fff",
                        padding: "0.25rem 0.75rem",
                        borderRadius: "4px",
                        fontSize: "0.75rem",
                        fontWeight: "600",
                      }}
                    >
                      {article.source}
                    </span>
                    <span
                      style={{
                        background: "#ff8c00",
                        color: "#fff",
                        padding: "0.25rem 0.75rem",
                        borderRadius: "4px",
                        fontSize: "0.75rem",
                        fontWeight: "600",
                        fontFamily: "'DM Mono', monospace",
                      }}
                    >
                      {article.relevance_score}/100
                    </span>
                  </div>

                  <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "1.1rem", color: "#333", fontFamily: "'EB Garamond', serif", fontWeight: "600" }}>
                    {article.title_en || "Untitled"}
                  </h3>

                  <p style={{ margin: "0 0 0.75rem 0", fontSize: "0.9rem", color: "#666", lineHeight: "1.5" }}>
                    {article.hook_en || article.raw_content?.slice(0, 120)}...
                  </p>

                  <p style={{ margin: "0", fontSize: "0.8rem", color: "#999" }}>
                    📅 {new Date(article.created_at).toLocaleDateString("en-IN")}
                  </p>
                </div>

                <div style={{ display: "flex", gap: "0.5rem", flexDirection: "column", minWidth: "80px" }}>
                  <button
                    onClick={() => updateArticleStatus(article.id, "approved")}
                    style={{
                      padding: "0.5rem 0.75rem",
                      background: "#228b22",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "0.85rem",
                      fontWeight: "600",
                    }}
                  >
                    ✓ Approve
                  </button>
                  <button
                    onClick={() => updateArticleStatus(article.id, "rejected")}
                    style={{
                      padding: "0.5rem 0.75rem",
                      background: "#dc143c",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "0.85rem",
                      fontWeight: "600",
                    }}
                  >
                    ✗ Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
