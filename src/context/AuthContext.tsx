import { useState, type ReactNode } from "react";
import type { AdminInfo } from "../types/auth";
import { AuthContext } from "./useAuth";

const CHAVE_TOKEN = "paroquia_admin_token";
const CHAVE_ADMIN = "paroquia_admin_info";

function tokenEstaExpirado(token: string): boolean {
    try {
        const partes = token.split(".");
        if (partes.length !== 3) return true;
        const base64 = partes[1]!.replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(base64)) as { exp?: number };
        if (typeof payload.exp !== "number") return false;
        return Date.now() >= payload.exp * 1000;
    } catch {
        return true;
    }
}

function carregarSessaoInicial(): { token: string | null; admin: AdminInfo | null } {
    try {
        const tokenSalvo = localStorage.getItem(CHAVE_TOKEN);
        if (!tokenSalvo || tokenEstaExpirado(tokenSalvo)) {
            localStorage.removeItem(CHAVE_TOKEN);
            localStorage.removeItem(CHAVE_ADMIN);
            return { token: null, admin: null };
        }

        const adminSalvo = localStorage.getItem(CHAVE_ADMIN);
        const admin = adminSalvo ? (JSON.parse(adminSalvo) as AdminInfo) : null;
        return { token: tokenSalvo, admin };
    } catch {
        localStorage.removeItem(CHAVE_TOKEN);
        localStorage.removeItem(CHAVE_ADMIN);
        return { token: null, admin: null };
    }
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [sessao, setSessao] = useState<{ token: string | null; admin: AdminInfo | null }>(
        carregarSessaoInicial
    );

    function login(novoToken: string, novoAdmin: AdminInfo) {
        localStorage.setItem(CHAVE_TOKEN, novoToken);
        localStorage.setItem(CHAVE_ADMIN, JSON.stringify(novoAdmin));
        setSessao({ token: novoToken, admin: novoAdmin });
    }

    function logout() {
        localStorage.removeItem(CHAVE_TOKEN);
        localStorage.removeItem(CHAVE_ADMIN);
        setSessao({ token: null, admin: null });
    }

    return (
        <AuthContext.Provider
            value={{
                token: sessao.token,
                admin: sessao.admin,
                autenticado: !!sessao.token,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
