import React, { useState, useEffect, useCallback } from "react";
import { listPlayers, hasMatches, createMatches } from "../../services/torneio";
import Navbar from "../../components/navbar";
import Swal from "sweetalert2";
import Loading from "../../components/assets/loading.gif";  // A imagem do spinner
import Breadcrumb from "../../components/breadcrumb";
import Footer from "../../components/footer";

const SorteioConfrontos = () => {
    const [players, setPlayers] = useState([]);
    const [rounds, setRounds] = useState([]);
    const [loading, setLoading] = useState(false);

    const fetchPlayers = async () => {
        setLoading(true); // Inicia o carregamento
        try {
            const playersList = await listPlayers();
            setPlayers(playersList);
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "Erro!",
                text: "Não foi possível carregar os jogadores. Tente novamente.",
            });
        } finally {
            setLoading(false); // Finaliza o carregamento
        }
    };

    const generateRoundRobin = (players) => {
        const numPlayers = players.length;

        if (numPlayers % 2 === 1) {
            players.push({ id: "fictitious", name: "Fictício" });
        }

        const rounds = [];
        const half = players.length / 2;

        let round = [];
        for (let i = 0; i < players.length - 1; i++) {
            round = [];
            for (let j = 0; j < half; j++) {
                const player1 = players[j];
                const player2 = players[players.length - 1 - j];

                round.push([player1, player2]);
            }
            rounds.push(round);

            players.splice(1, 0, players.pop());
        }

        return rounds;
    };

    const generateTurnoReturno = useCallback((players) => {
        const firstTurnRounds = generateRoundRobin(players);

        const secondTurnRounds = firstTurnRounds.map(round =>
            round.map(match => [match[1], match[0]]) // Inverte os confrontos para o segundo turno
        );

        return [...firstTurnRounds, ...secondTurnRounds];
    }, []);

    const saveAllMatches = async () => {
        const matchesExist = await hasMatches();
        if (matchesExist) {
            Swal.fire({
                icon: "warning",
                title: "Sistema já possui confrontos!",
                text: "Para salvar novos sorteios, é necessário resetar o sistema.",
                confirmButtonText: "Ok",
                customClass: {
                    confirmButton: "btn btn-lg btn-warning w-100",
                },
                buttonsStyling: false,
            });
            return;
        }

        // Exibe o SweetAlert com o spinner de loading Salvando confrontos...
        const loadingAlert = Swal.fire({
            title: "Salvando confrontos...",
            text: "Aguarde enquanto os confrontos estão sendo salvos.",
            imageUrl: Loading, // Seu spinner customizado
            imageWidth: 150,
            imageHeight: 150,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
            },
            allowOutsideClick: false, // Impede fechar ao clicar fora
            allowEscapeKey: false // Impede fechar ao pressionar ESC
        });

        setLoading(true); // Inicia o carregamento

        const firstTurnRounds = rounds.slice(0, rounds.length / 2);
        const isReal = (match) => match[0].id !== "fictitious" && match[1].id !== "fictitious";

        // Monta todos os confrontos (turno 1 e turno 2) e salva de uma só vez
        const newMatches = rounds.flatMap((round, roundIndex) =>
            round.filter(isReal).map((match) => ({
                idPlayer1: match[0].id,
                idPlayer2: match[1].id,
                round: roundIndex,
                turno: roundIndex < firstTurnRounds.length ? 1 : 2,
            }))
        );

        let saved = false;
        try {
            await createMatches(newMatches);
            saved = true;
        } catch (error) {
            console.error("Erro ao salvar os confrontos:", error);
        }

        setLoading(false); // Finaliza o carregamento
        loadingAlert.close(); // Fecha o SweetAlert de carregamento

        if (saved) {
            Swal.fire({
                icon: "success",
                title: "Confrontos Salvos!",
                text: "Todos os confrontos foram salvos com sucesso.",
                confirmButtonText: 'Ok!',
                customClass: {
                    confirmButton: "btn btn-lg btn-success w-100",
                },
                buttonsStyling: false,
            });
        } else {
            Swal.fire({
                icon: "error",
                title: "Erro!",
                text: "Não foi possível salvar os confrontos. Tente novamente.",
            });
        }
    };

    const reshuffleMatches = () => {
        const shuffledPlayers = [...players].sort(() => Math.random() - 0.5); // Embaralha os jogadores aleatoriamente
        const newRounds = generateTurnoReturno(shuffledPlayers); // Gera as novas rodadas com os jogadores embaralhados
        setRounds(newRounds); // Atualiza as rodadas
        console.log("Partidas embaralhadas novamente.");
    };

    useEffect(() => {
        fetchPlayers();
    }, []);

    useEffect(() => {
        if (players.length > 1) {
            const roundsWithTurnoReturno = generateTurnoReturno(players);
            setRounds(roundsWithTurnoReturno);
        }
    }, [players, generateTurnoReturno]);

    return (
        <>
            <Navbar />
            <div className="container mt-5 d-flex flex-column  text-center" style={{ minHeight: '60vh' }}>

                <Breadcrumb tituloAnterior="Cad de Jogadores" linkAnterior="/CadastroJogadores" tituloProximo="Inserir Resultados" linkProximo="/InserirResultados" />

                <h2 className="my-4 text-success"><b>Sorteio de Confrontos</b></h2>

                {loading ? (
                    <div className="d-flex justify-content-center">
                        <div className="spinner-border text-center" role="status">
                            <span className="visually-hidden">Carregando...</span>
                        </div>
                    </div>
                ) : rounds.length === 0 ? (
                    <p>Não há partidas sorteadas.</p>
                ) : (
                    <div className="d-flex flex-wrap justify-content-center align-items-center gap-1 text-center">
                        <div className="w-48">
                            <h3 className="mb-4"><b>Turno 1</b></h3>
                            {rounds.slice(0, rounds.length / 2).map((round, index) => (
                                <div key={index} className="mb-4">
                                    <h4>Rodada {index + 1}</h4>
                                    <ul className="list-group">
                                        {round.map((match, i) => (
                                            <li key={i} className="list-group-item">
                                                {match[0].name} vs {match[1].name}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>

                        <div className="w-48">
                            <h3 className="mb-4"><b>Turno 2</b></h3>
                            {rounds.slice(rounds.length / 2).map((round, index) => (
                                <div key={index} className="mb-4">
                                    <h4>Rodada {index + 1}</h4>
                                    <ul className="list-group">
                                        {round.map((match, i) => (
                                            <li key={i} className="list-group-item">
                                                {match[0].name} vs {match[1].name}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="mt-4 d-flex flex-column gap-3">
                    <button onClick={saveAllMatches} className="btn btn-lg btn-success me-3 w-100">
                        Salvar Todos os Confrontos
                    </button>
                    <button onClick={reshuffleMatches} className="btn btn-lg btn-dark mt-3">
                        Embaralhar Novamente
                    </button>
                </div>
            </div>
            <Footer />
        </>
    );
};

export default SorteioConfrontos;
