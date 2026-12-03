import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// KNN logic with proper handling of "Sin preferencia" / "Cualquiera"
function map_size(val: string): number | null {
    const v = String(val || '').toLowerCase();
    if (!v || v.includes("sin preferencia") || v.includes("cualquiera")) return null;
    if (v.includes("pequeño") || v.includes("chico") || v.includes("small")) return 1;
    if (v.includes("grande") || v.includes("large")) return 3;
    return 2;
}
function map_energy(val: string): number {
    const v = String(val || '').toLowerCase();
    if (v.includes("bajo") || v.includes("low") || v.includes("tranquil")) return 1;
    if (v.includes("alto") || v.includes("high") || v.includes("activ")) return 3;
    return 2;
}
function map_exp(val: string): number {
    const v = String(val || '').toLowerCase();
    if (v.includes("no tengo experiencia") || v.includes("primerizo") || v.includes("principiante")) return 1;
    if (v.includes("avanzad") || v.includes("experto")) return 3;
    if (v.includes("experiencia") || v.includes("intermedio")) return 2;
    return 1;
}
function map_house(val: string): number {
    const v = String(val || '').toLowerCase();
    if (v.includes("departamento")) return 1;
    if (v.includes("grande") || v.includes("campo") || v.includes("finca")) return 3;
    return 2;
}
function map_age_group(val: string): number | null {
    const v = String(val || '').toLowerCase();
    if (!v || v.includes("cualquiera") || v.includes("sin preferencia")) return null;
    if (v.includes("cachorro")) return 1;
    if (v.includes("joven")) return 2;
    if (v.includes("adulto")) return 3;
    if (v.includes("senior")) return 4;
    return null;
}
function map_dog_age(months: number | null): number {
    if (!months) return 2;
    if (months <= 12) return 1;
    if (months <= 36) return 2;
    if (months <= 84) return 3;
    return 4;
}

export async function POST(request: Request) {
    try {
        const { user_id, prefs, fav_dog_ids = [], requested_dog_ids = [] } = await request.json();
        if (!prefs) {
            return NextResponse.json({ error: 'Preferencias no encontradas' }, { status: 400 });
        }

        const { data: dogsData } = await supabase
            .from('dogs')
            .select('*')
            .eq('is_adopted', false);

        const all_dogs = dogsData || [];

        // También excluir perros por los que el usuario ya tiene solicitud activa
        const excludedIds = new Set<string>([...fav_dog_ids, ...requested_dog_ids]);
        if (user_id) {
            const { data: userReqs } = await supabase
                .from('adoption_requests')
                .select('dog_id, status')
                .eq('client_id', user_id)
                .neq('status', 'rejected');
            (userReqs || []).forEach((r) => {
                if (r.dog_id) excludedIds.add(r.dog_id);
            });
        }

        const prefSize = map_size(prefs.preferred_size || "");
        const prefEnergy = map_energy(prefs.activity_level || "");
        const prefExp = map_exp(prefs.experience_level || "");
        const prefHouse = map_house(prefs.housing_type || "");
        const prefAge = map_age_group(prefs.preferred_age_group || "");

        const scored_dogs = [];

        for (const d of all_dogs) {
            if (excludedIds.has(d.id)) continue;

            // Excluir incompatibilidades críticas de convivencia
            if (prefs.has_kids && d.good_with_kids === false) continue;
            if (prefs.has_cats && d.good_with_cats === false) continue;
            if (prefs.has_dogs && d.good_with_other_dogs === false) continue;

            const dims: Array<{ u: number; d: number; maxDiff: number }> = [
                { u: prefEnergy, d: map_energy(d.energy_level || ""), maxDiff: 2 },
                { u: prefExp, d: map_exp(d.experience_level_required || ""), maxDiff: 2 },
                { u: prefHouse, d: map_house(d.housing_type_recommended || ""), maxDiff: 2 },
            ];

            if (prefSize !== null) {
                dims.push({ u: prefSize, d: map_size(d.size || "") ?? 2, maxDiff: 2 });
            }
            if (prefAge !== null) {
                dims.push({ u: prefAge, d: map_dog_age(d.age_months), maxDiff: 3 });
            }

            const sumSq = dims.reduce((acc, item) => acc + Math.pow(item.u - item.d, 2), 0);
            const maxSumSq = dims.reduce((acc, item) => acc + Math.pow(item.maxDiff, 2), 0);
            const dist = Math.sqrt(sumSq);
            const maxDist = Math.sqrt(maxSumSq) || 1;

            const match_pct = Math.max(15, Math.min(99, Math.round((1 - dist / maxDist) * 100)));
            scored_dogs.push({ ...d, match_percentage: match_pct });
        }

        scored_dogs.sort((a, b) => b.match_percentage - a.match_percentage);

        return NextResponse.json({ matches: scored_dogs });
    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
