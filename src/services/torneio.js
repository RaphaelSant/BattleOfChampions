// Camada de acesso a dados do torneio (Supabase).
// Devolve os objetos no mesmo formato que as páginas já usavam com o Firestore.
import { supabase } from "../supabase";

const unwrap = ({ data, error }) => {
    if (error) throw error;
    return data;
};

const toPlayer = (row) => ({
    id: row.id,
    name: row.name,
    wins: row.wins,
    draws: row.draws,
    losses: row.losses,
    goalsFor: row.goals_for,
    goalsAgainst: row.goals_against,
    goalDifference: row.goal_difference,
    points: row.points,
});

const toMatch = (row) => ({
    id: row.id,
    idPlayer1: row.player1_id,
    idPlayer2: row.player2_id,
    player1: row.p1?.name ?? "",
    player2: row.p2?.name ?? "",
    player1Goals: row.player1_goals,
    player2Goals: row.player2_goals,
    result: row.result,
    round: row.round,
    turno: row.turno,
});

const MATCH_COLUMNS =
    "id, player1_id, player2_id, player1_goals, player2_goals, result, round, turno, " +
    "p1:players!player1_id(name), p2:players!player2_id(name)";

// ---------- Jogadores ----------

export const listPlayers = async () => {
    const rows = unwrap(
        await supabase.from("player_standings").select("*").order("created_at")
    );
    return rows.map(toPlayer);
};

export const createPlayer = async (name) => {
    unwrap(await supabase.from("players").insert({ name: name.trim().toUpperCase() }));
};

export const deletePlayer = async (id) => {
    unwrap(await supabase.from("players").delete().eq("id", id));
};

// ---------- Partidas ----------

export const listMatches = async () => {
    const rows = unwrap(
        await supabase
            .from("matches")
            .select(MATCH_COLUMNS)
            .order("round")
            .order("turno")
            .order("id")
    );
    return rows.map(toMatch);
};

export const hasMatches = async () => {
    const { count, error } = await supabase
        .from("matches")
        .select("id", { count: "exact", head: true });
    if (error) throw error;
    return count > 0;
};

// matches: [{ idPlayer1, idPlayer2, round, turno }]
export const createMatches = async (matches) => {
    const rows = matches.map((m) => ({
        player1_id: m.idPlayer1,
        player2_id: m.idPlayer2,
        round: m.round,
        turno: m.turno,
    }));
    unwrap(await supabase.from("matches").insert(rows));
};

export const saveMatchResult = async (id, player1Goals, player2Goals) => {
    const g1 = Number(player1Goals);
    const g2 = Number(player2Goals);
    const result = g1 === g2 ? "draw" : g1 > g2 ? "win" : "loss";
    unwrap(
        await supabase
            .from("matches")
            .update({ player1_goals: g1, player2_goals: g2, result })
            .eq("id", id)
            .select("id")
            .single()
    );
};

// ---------- Sistema ----------

export const resetTournament = async () => {
    unwrap(await supabase.rpc("reset_tournament"));
};
