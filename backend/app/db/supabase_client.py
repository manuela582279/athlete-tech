from __future__ import annotations

import os
from typing import Any, Dict, List, Optional

try:
    from supabase import create_client, Client
except Exception:  # pragma: no cover - supabase optional
    create_client = None
    Client = None


class SupabaseClient:
    def __init__(self) -> None:
        self.url = os.environ.get("SUPABASE_URL")
        self.key = os.environ.get("SUPABASE_KEY")
        self.client: Optional[Client] = None
        if create_client and self.url and self.key:
            self.client = create_client(self.url, self.key)

    def enabled(self) -> bool:
        return self.client is not None

    def insert_analysis(self, record: Dict[str, Any]) -> Dict[str, Any]:
        if not self.client:
            raise RuntimeError("Supabase client not configured")
        res = self.client.table("analyses").insert(record).execute()
        return res.data

    def update_analysis(self, analysis_id: str, updates: Dict[str, Any]) -> Dict[str, Any]:
        if not self.client:
            raise RuntimeError("Supabase client not configured")
        res = self.client.table("analyses").update(updates).eq("id", analysis_id).execute()
        return res.data

    def get_analysis(self, analysis_id: str) -> Optional[Dict[str, Any]]:
        if not self.client:
            return None
        res = self.client.table("analyses").select("*").eq("id", analysis_id).limit(1).execute()
        return res.data[0] if res.data else None

    def list_analyses(self, limit: int = 100) -> List[Dict[str, Any]]:
        if not self.client:
            return []
        res = self.client.table("analyses").select("*").order("created_at", desc=True).limit(limit).execute()
        return res.data or []

    def delete_analyses_by_status(self, status: str) -> int:
        if not self.client:
            return 0
        res = self.client.table("analyses").delete().eq("status", status).execute()
        return len(res.data or [])


supabase_client = SupabaseClient()
