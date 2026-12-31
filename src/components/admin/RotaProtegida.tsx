import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

export default function RotaProtegida({ children }: { children: ReactNode }) {
    const { autenticado } = useAuth();

    if (!autenticado) {
        return <Navigate to="/admin/login" replace />;
    }

    return <>{children}</>;
}