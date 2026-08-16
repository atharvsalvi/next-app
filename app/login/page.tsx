// app/login/page.tsx
"use client";

import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { createClient } from '@/lib/supabase/client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Dynamic URL helper
const getURL = () => {
  let url =
    process?.env?.NEXT_PUBLIC_SITE_URL ??
    process?.env?.NEXT_PUBLIC_VERCEL_URL ??
    'http://localhost:3000/';
    
  url = url.startsWith('http') ? url : `https://${url}`;
  return url.endsWith('/') ? url : `${url}/`;
};

export default function LoginPage() {
  const [supabase] = useState(() => createClient());
  const router = useRouter();
  const currentRedirectUrl = getURL();

  console.log("Supabase Auth Redirect URL is:", currentRedirectUrl);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        router.push('/dashboard'); 
        router.refresh(); 
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase, router]);

  return (
    <div className="max-w-md mx-auto mt-20 p-6 border rounded-lg shadow-sm">
      <h1 className="text-2xl font-bold mb-6 text-center">Welcome</h1>
      
      <Auth
        supabaseClient={supabase}
        appearance={{ theme: ThemeSupa }}
        providers={['google', 'github']} 
        theme="default"
        redirectTo={getURL()} // <--- Dynamically passes localhost or Vercel URL here
      />
    </div>
  );
}