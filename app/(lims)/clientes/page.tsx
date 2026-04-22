import { createClient } from "@/lib/supabase/server"
import { ClientsManager } from "@/components/lims/clients-manager"

export default async function ClientesPage() {
  const supabase = await createClient()

  const { data: clients, error } = await supabase
    .from("clients")
    .select("*")
    .order("name", { ascending: true })

  if (error) {
    console.error("Error cargando clientes:", error)
  }

  return <ClientsManager clients={clients ?? []} />
}