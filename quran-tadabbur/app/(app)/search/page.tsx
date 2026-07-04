import { redirect } from "next/navigation";
import SearchView from "@/components/search/SearchView";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function SearchPage() {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);
  if (!user) redirect("/login?next=/search");

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-navy">Search Quran</h1>
        <p className="text-sm text-navy-light mt-1">
          Search in English (Sahih International) or Urdu (Maulana Maududi).
        </p>
      </header>
      <SearchView />
    </div>
  );
}
