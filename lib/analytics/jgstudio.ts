/**
 * Registra un nuevo lead en el sistema central de analíticas de JGStudio
 */
export async function registrarLead() {
  const supabaseUrl = 'https://qxgfijtibracrrlhceeo.supabase.co';
  const supabaseAnonKey = 'sb_publishable_SAujRd5vtbNvHU4pxJj5Kw_iEvTbs8w';
  const projectId = '0d72a9bb-fa95-418b-9f44-e4684f97ab7e';

  try {
    const resGet = await fetch(supabaseUrl + '/rest/v1/proyectos?id=eq.' + projectId + '&select=leads', {
      headers: { 'apikey': supabaseAnonKey, 'Authorization': 'Bearer ' + supabaseAnonKey }
    });
    const data = await resGet.json();
    const leadsActuales = parseInt(data[0]?.leads || "0", 10);
    await fetch(supabaseUrl + '/rest/v1/proyectos?id=eq.' + projectId, {
      method: 'PATCH',
      headers: { 
        'apikey': supabaseAnonKey, 
        'Authorization': 'Bearer ' + supabaseAnonKey,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({ leads: (leadsActuales + 1).toString() })
    });
    console.log('[JGStudio Analytics] Lead registrado con éxito');
  } catch(e) {
    console.error('[JGStudio Lead Error]:', e);
  }
}

export const registrarLeadJGStudio = registrarLead;
