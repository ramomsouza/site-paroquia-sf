import { createContext, useContext } from "react";
import type { AdminInfo } from "../types/auth";

export interface AuthContextValue {
    token: string | null;
    admin: AdminInfo | null;
    autenticado: boolean;
    login: (token: string, admin: AdminInfo) => void;
    logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth() {
    const contexto = useContext(AuthContext);
    if (!contexto) {
        throw new Error("useAuth precisa ser usado dentro de <AuthProvider>");
    }
    return contexto;
}
