// PrivateRoute.js
import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "../../supabase";

function PrivateRoute({ children }) {
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        // Dispara INITIAL_SESSION logo ao assinar, e depois a cada login/logout
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setIsAuthenticated(!!session);
            setLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    if (loading) {
        return (
            <div
                className="d-flex justify-content-center align-items-center"
                style={{ height: "100vh" }} // Isso faz o container ter a altura total da tela
            >
                <div className="spinner-grow text-success" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
            </div>
        ); // Ou um componente de loading, caso necessário
    }

    if (!isAuthenticated) {
        return <Navigate to="/" />; // Redireciona para a página de login
    }

    return children;
}

export default PrivateRoute;
