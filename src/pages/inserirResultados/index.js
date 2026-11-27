import React, { useState, useEffect, useCallback } from "react";
import { listMatches, saveMatchResult as saveMatchResultDb } from "../../services/torneio";
import Navbar from "../../components/navbar";
import Swal from "sweetalert2";
import Loading from "../../components/assets/loading.gif";
import Breadcrumb from "../../components/breadcrumb";
import Footer from "../../components/footer";

const InserirResultados = () => {
    const [matches, setMatches] = useState([]);
    const [matchResults, setMatchResults] = useState({ player1Goals: 0, player2Goals: 0 });
    const [currentMatch, setCurrentMatch] = useState(null);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);  // Adiciona o estado de carregamento

    const groupByRound = useCallback((matches) => {
        return matches.reduce((acc, match) => {
            if (!acc[match.round]) acc[match.round] = [];
            acc[match.round].push(match);
            return acc;
        }, {});
    }, []); // Dependências vazias, pois a função não depende de nenhum estado ou props

    const groupMatchesByTurnAndRound = useCallback((matches) => {
        const grouped = { turno1: [], turno2: [] };

        matches.forEach((match) => {
            if (match.turno === 1) {
                grouped.turno1.push(match);
            } else if (match.turno === 2) {
                grouped.turno2.push(match);
            }
        });

        grouped.turno1 = groupByRound(grouped.turno1);  // Se groupByRound for uma função externa, use useCallback nela também
        grouped.turno2 = groupByRound(grouped.turno2);

        return grouped;
    }, [groupByRound]);  // Adiciona 'groupByRound' à lista de dependências se necessário

    const fetchMatches = useCallback(async () => {
        setIsLoading(true);
        try {
            const matchesList = await listMatches();

            const pendingMatches = matchesList.filter((match) => match.result === "pending");
            const groupedMatches = groupMatchesByTurnAndRound(pendingMatches);

            setMatches(groupedMatches);
            setIsLoading(false);
        } catch (error) {
            console.error("Erro ao buscar confrontos:", error);
            setError("Erro ao carregar os confrontos. Tente novamente.");
        }
    }, [groupMatchesByTurnAndRound]); // Aqui você pode adicionar as dependências de qualquer coisa que a função use (se necessário)



    const loadMatch = (index, turno, round) => {
        if (turno === 1) {
            const turno1Rounds = Object.keys(matches.turno1);
            if (turno1Rounds.length > 0) {
                const match = matches.turno1[round][index];
                setCurrentMatch(match);
                setMatchResults({
                    player1Goals: match.player1Goals || 0,
                    player2Goals: match.player2Goals || 0,
                });
            }
        } else if (turno === 2) {
            const turno2Rounds = Object.keys(matches.turno2);
            if (turno2Rounds.length > 0) {
                const match = matches.turno2[round][index];
                setCurrentMatch(match);
                setMatchResults({
                    player1Goals: match.player1Goals || 0,
                    player2Goals: match.player2Goals || 0,
                });
            }
        }

        // Rola até o topo da partida
        const topoElement = document.getElementById("topo");
        if (topoElement) {
            topoElement.scrollIntoView({ behavior: "smooth" });
        }
    };

    const handleResultChange = (player1Goals, player2Goals) => {
        setMatchResults({
            player1Goals: player1Goals || 0,
            player2Goals: player2Goals || 0,
        });
    };

    const incrementGoal = (player) => {
        setMatchResults((prev) => ({
            ...prev,
            [`${player}Goals`]: prev[`${player}Goals`] + 1,
        }));
    };

    const decrementGoal = (player) => {
        setMatchResults((prev) => ({
            ...prev,
            [`${player}Goals`]: Math.max(prev[`${player}Goals`] - 1, 0),
        }));
    };

    const saveMatchResult = async () => {
        if (currentMatch) {
            setIsLoading(true);  // Ativa o spinner de carregamento
            Swal.fire({
                title: 'Aguarde',
                text: 'Salvando placar...',
                imageUrl: Loading, // Aqui você pode usar a URL do gif do spinner
                imageWidth: 150,
                imageHeight: 150,
                showConfirmButton: false,
                willOpen: () => {
                    Swal.showLoading(); // Exibe o spinner de carregamento
                }
            });

            try {
                // A classificação é calculada automaticamente no banco (view player_standings)
                await saveMatchResultDb(currentMatch.id, matchResults.player1Goals, matchResults.player2Goals);

                Swal.fire({
                    icon: "success",
                    title: "Resultado Salvo!",
                    text: "O resultado da partida foi salvo com sucesso.",
                    customClass: {
                        confirmButton: "btn btn-lg btn-success w-100",
                    },
                    buttonsStyling: false
                });

                setCurrentMatch(null);
                fetchMatches();
            } catch (error) {
                console.error("Erro ao salvar resultado:", error);
                setError("Erro ao salvar o resultado da partida. Tente novamente.");
                Swal.fire({
                    icon: "error",
                    title: "Erro!",
                    text: "Não foi possível salvar o resultado. Tente novamente.",
                });
            } finally {
                setIsLoading(false);  // Desativa o spinner
            }
        }
    };

    useEffect(() => {
        fetchMatches();
    }, [fetchMatches]); // Adiciona fetchMatches como dependência

    return (
        <>
            <Navbar />

            <div className="text-center container mt-5 d-flex flex-column" style={{ minHeight: '60vh' }}>
                <Breadcrumb tituloAnterior="Sort. de Confrontos" linkAnterior="/SorteioConfrontos" tituloProximo="Hist. de Part." linkProximo="/HistoricoPartidas" />

                <h2 className="my-4 text-success"><b>Inserir Resultados</b></h2>

                {error && <p className="text-danger">{error}</p>}

                {currentMatch ? (
                    <div className="mb-4" id="topo">
                        <h3>Rodada {currentMatch.round + 1} </h3>
                        <h3>{currentMatch.player1} vs {currentMatch.player2}</h3>
                        <div className="mb-3 mt-3">
                            <label htmlFor="player1Goals" className="form-label">Gols <b>{currentMatch.player1}</b>: </label>
                            <div className="input-group">
                                <button
                                    className="btn btn-danger"
                                    onClick={() => decrementGoal("player1")}
                                >
                                    -
                                </button>
                                <input
                                    type="number"
                                    id="player1Goals"
                                    className="form-control text-center"
                                    value={matchResults.player1Goals}
                                    onChange={(e) => handleResultChange(e.target.value, matchResults.player2Goals)}
                                />
                                <button
                                    className="btn btn-success"
                                    onClick={() => incrementGoal("player1")}
                                >
                                    +
                                </button>
                            </div>
                        </div>
                        <div className="mb-3">
                            <label htmlFor="player2Goals" className="form-label">Gols <b>{currentMatch.player2}</b>: </label>
                            <div className="input-group">
                                <button
                                    className="btn btn-danger"
                                    onClick={() => decrementGoal("player2")}
                                >
                                    -
                                </button>
                                <input
                                    type="number"
                                    id="player2Goals"
                                    className="form-control text-center"
                                    value={matchResults.player2Goals}
                                    onChange={(e) => handleResultChange(matchResults.player1Goals, e.target.value)}
                                />
                                <button
                                    className="btn btn-success"
                                    onClick={() => incrementGoal("player2")}
                                >
                                    +
                                </button>
                            </div>
                        </div>
                        <button
                            onClick={saveMatchResult}
                            className="btn btn-lg btn-primary w-100 mt-2"
                            disabled={isLoading} // Desabilita o botão enquanto carrega
                        >
                            {isLoading ? (
                                <div className="spinner-border text-light" role="status">
                                    <span className="visually-hidden">Carregando...</span>
                                </div>
                            ) : (
                                "Salvar Resultado"
                            )}
                        </button>
                    </div>
                ) : (
                    <p>Selecione uma partida para editar.</p>
                )}

                <div className="mt-5">
                    <h3 className="mb-4">Lista de Confrontos Pendentes</h3>

                    {/* Exibe o spinner enquanto estiver carregando */}
                    {isLoading ? (
                        <div className="d-flex justify-content-center">
                            <div className="spinner-border text-success" role="status">
                                <span className="visually-hidden">Carregando...</span>
                            </div>
                        </div>
                    ) : matches.length === 0 ||
                        ((!matches.turno1 || Object.keys(matches.turno1).length === 0) &&
                            (!matches.turno2 || Object.keys(matches.turno2).length === 0)) ? (
                        <p>Não há confrontos pendentes para exibir.</p>
                    ) : (
                        <>
                            {Object.keys(matches.turno1).length > 0 && (
                                <div className="mb-4">
                                    <h4 className="mb-3"><b>Turno 1</b></h4>
                                    {Object.keys(matches.turno1).map((round, index) => (
                                        <div key={index} className="mt-4">
                                            <h5>Rodada {parseInt(round) + 1}</h5>
                                            <ul className="list-group">
                                                {matches.turno1[round].map((match, i) => (
                                                    <li key={match.id} className="list-group-item d-flex justify-content-between align-items-center">
                                                        {match.player1} vs {match.player2}
                                                        <button
                                                            className="btn btn-warning btn-sm"
                                                            onClick={() => loadMatch(i, match.turno, match.round)}
                                                        >
                                                            Editar
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {Object.keys(matches.turno2).length > 0 && (
                                <div className="mb-4">
                                    <h4 className="mb-3"><b>Turno 2</b></h4>
                                    {Object.keys(matches.turno2).map((round, index) => (
                                        <div key={index} className="mt-4">
                                            <h5>Rodada {parseInt(round) + 1}</h5>
                                            <ul className="list-group">
                                                {matches.turno2[round].map((match, i) => (
                                                    <li key={match.id} className="list-group-item d-flex justify-content-between align-items-center">
                                                        {match.player1} vs {match.player2}
                                                        <button
                                                            className="btn btn-warning btn-sm"
                                                            onClick={() => loadMatch(i, match.turno, match.round)}
                                                        >
                                                            Editar
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>

            </div>
            <Footer />
        </>
    );
};

export default InserirResultados;
