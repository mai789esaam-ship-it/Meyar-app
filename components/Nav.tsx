"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Nav() {
  const [email, setEmail] = useState<string | null>(null);
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    const loadRole = async (uid?: string) => {
      if (!uid) { setAdmin(false); return; }
      const { data } = await supabase.from("profiles").select("role").eq("id", uid).single();
      setAdmin(data?.role === "admin");
    };
    supabase.auth.getSession().then(({ data }) => {
      setEmail(data.session?.user.email ?? null);
      loadRole(data.session?.user.id);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setEmail(s?.user.email ?? null);
      loadRole(s?.user.id);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <header className="bg-navy text-beige sticky top-0 z-10">
      <div className="max-w-5xl mx-auto flex items-center gap-4 p-3 overflow-x-auto whitespace-nowrap">
        <Link href="/" className="flex items-center"><img src="/logo.png" alt="مِعيار MEYAR" className="h-9 w-auto" /></Link>
        <Link href="/subjects">المواد الجامعية</Link>
        <Link href="/dashboard">لوحتي</Link>
        {admin && <Link href="/admin" className="text-gold font-bold">الإدارة</Link>}
        <div className="flex-1" />
        {email ? (
          <button className="text-gold" onClick={() => supabase.auth.signOut()}>خروج</button>
        ) : (
          <Link href="/auth" className="btn">دخول / تسجيل</Link>
        )}
      </div>
    </header>
  );
}
