import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const message = typeof body?.message === 'string' ? body.message.trim() : '';
        const history = Array.isArray(body?.history) ? body.history : [];

        if (!message) {
            return NextResponse.json({ reply: 'Por favor escribe un mensaje para poder ayudarte.' }, { status: 400 });
        }

        if (message.length > 1500) {
            return NextResponse.json({ reply: 'Tu mensaje es un poco largo. Intenta resumirlo en menos de 1500 caracteres.' }, { status: 400 });
        }

        const groqKey = process.env.GROQ_API_KEY;
        if (!groqKey) {
            return NextResponse.json({
                reply: 'El asistente de IA aún no tiene configurada la clave de API en este entorno.'
            }, { status: 503 });
        }

        // 1. Obtener únicamente perros disponibles para adopción
        const { data: dogs } = await supabase
            .from('dogs')
            .select('name, breed, size, age_months, energy_level, temperament, good_with_kids, good_with_cats, good_with_other_dogs, photo_url')
            .eq('is_adopted', false);

        const system_prompt = `
Eres 'Huellitas AI', un asistente experto en adopción de perros.
Tu trabajo es leer el catálogo de perros DISPONIBLES y recomendarle al usuario el mejor match según su estilo de vida.
Aquí está la lista de perros disponibles en adopción actualmente: ${JSON.stringify(dogs || [])}

Reglas MUY IMPORTANTES:
1. Sé EXTREMADAMENTE conciso y directo. Responde en 1 o 2 párrafos cortos como máximo.
2. Cuando recomiendes a uno o más perros de la lista, DEBES agregar SIEMPRE al final de tu respuesta la etiqueta especial [DOG_CARD:NombreExactoDelPerro] para cada perro recomendado.
   Ejemplo si recomiendas a Lucas:
   [DOG_CARD:Lucas]
   Usa exactamente el nombre registrado sin espacios adicionales ni signos de puntuación dentro de los corchetes. ESTÁ ESTRICTAMENTE PROHIBIDO USAR ETIQUETAS HTML <img> PARA FOTOS.
3. Si no hay perros disponibles que cumplan exactamente con algo, sé honesto y sugiere la alternativa más cercana.
4. Sé muy conversacional y empático. Puedes usar **negritas** para enfatizar. Responde siempre en español.
`;

        const recentHistory = history
            .filter((m: any) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
            .slice(-6)
            .map((m: any) => ({ role: m.role, content: m.content.slice(0, 800) }));

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${groqKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: "openai/gpt-oss-20b",
                messages: [
                    { role: "system", content: system_prompt },
                    ...recentHistory,
                    { role: "user", content: message }
                ],
                temperature: 0.7,
                max_tokens: 2048
            })
        });

        if (!response.ok) {
            const errText = await response.text().catch(() => '');
            console.error('Groq API error:', response.status, errText);
            return NextResponse.json({
                reply: 'El asistente está recibiendo muchas consultas en este momento. Intenta de nuevo en unos segundos.'
            }, { status: 502 });
        }

        const data = await response.json();
        const reply = data?.choices?.[0]?.message?.content || 'No pude generar una respuesta.';

        if (data?.usage) {
            try {
                await supabase.from('ai_usage').insert({
                    prompt_tokens: data.usage.prompt_tokens,
                    completion_tokens: data.usage.completion_tokens,
                    total_tokens: data.usage.total_tokens
                });
            } catch (mErr) {
                console.warn('Error registrando métricas de IA:', mErr);
            }
        }

        return NextResponse.json({ reply });
    } catch (e: any) {
        return NextResponse.json({ reply: `Lo siento, hubo un error procesando tu solicitud: ${e.message}` }, { status: 500 });
    }
}
