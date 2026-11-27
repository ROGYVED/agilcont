export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      auditoria: {
        Row: {
          alvo: string | null;
          detalhes: Json;
          empresa_id: string | null;
          escritorio_id: string;
          evento: string;
          hash: string;
          hash_anterior: string | null;
          id: number;
          ocorrido_em: string;
          seq: number;
          tipo: string;
          usuario_id: string | null;
        };
        Insert: {
          alvo?: string | null;
          detalhes?: Json;
          empresa_id?: string | null;
          escritorio_id: string;
          evento: string;
          hash: string;
          hash_anterior?: string | null;
          id?: never;
          ocorrido_em?: string;
          seq: number;
          tipo: string;
          usuario_id?: string | null;
        };
        Update: {
          alvo?: string | null;
          detalhes?: Json;
          empresa_id?: string | null;
          escritorio_id?: string;
          evento?: string;
          hash?: string;
          hash_anterior?: string | null;
          id?: never;
          ocorrido_em?: string;
          seq?: number;
          tipo?: string;
          usuario_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "auditoria_escritorio_id_fkey";
            columns: ["escritorio_id"];
            isOneToOne: false;
            referencedRelation: "escritorios";
            referencedColumns: ["id"];
          },
        ];
      };
      convites: {
        Row: {
          aceito_em: string | null;
          aceito_por: string | null;
          convidado_por: string;
          criado_em: string;
          email: string;
          escritorio_id: string;
          expira_em: string;
          id: string;
          papel: Database["public"]["Enums"]["papel"];
          token_hash: string;
        };
        Insert: {
          aceito_em?: string | null;
          aceito_por?: string | null;
          convidado_por: string;
          criado_em?: string;
          email: string;
          escritorio_id: string;
          expira_em?: string;
          id?: string;
          papel: Database["public"]["Enums"]["papel"];
          token_hash: string;
        };
        Update: {
          aceito_em?: string | null;
          aceito_por?: string | null;
          convidado_por?: string;
          criado_em?: string;
          email?: string;
          escritorio_id?: string;
          expira_em?: string;
          id?: string;
          papel?: Database["public"]["Enums"]["papel"];
          token_hash?: string;
        };
        Relationships: [
          {
            foreignKeyName: "convites_escritorio_id_fkey";
            columns: ["escritorio_id"];
            isOneToOne: false;
            referencedRelation: "escritorios";
            referencedColumns: ["id"];
          },
        ];
      };
      empresas: {
        Row: {
          abertura: string | null;
          atualizado_em: string;
          cnae_principal: string | null;
          cnaes_secundarios: string[];
          cnpj: string;
          criado_em: string;
          criado_por: string | null;
          escritorio_id: string;
          id: string;
          municipio: string | null;
          natureza_juridica: string | null;
          nome_fantasia: string | null;
          optante_mei: boolean | null;
          optante_simples: boolean | null;
          origem_campos: Json;
          razao_social: string;
          referencia_base: string | null;
          regime_atual: Database["public"]["Enums"]["regime"];
          responsavel_id: string | null;
          situacao: Database["public"]["Enums"]["situacao_cadastral"] | null;
          uf: string | null;
        };
        Insert: {
          abertura?: string | null;
          atualizado_em?: string;
          cnae_principal?: string | null;
          cnaes_secundarios?: string[];
          cnpj: string;
          criado_em?: string;
          criado_por?: string | null;
          escritorio_id: string;
          id?: string;
          municipio?: string | null;
          natureza_juridica?: string | null;
          nome_fantasia?: string | null;
          optante_mei?: boolean | null;
          optante_simples?: boolean | null;
          origem_campos?: Json;
          razao_social: string;
          referencia_base?: string | null;
          regime_atual?: Database["public"]["Enums"]["regime"];
          responsavel_id?: string | null;
          situacao?: Database["public"]["Enums"]["situacao_cadastral"] | null;
          uf?: string | null;
        };
        Update: {
          abertura?: string | null;
          atualizado_em?: string;
          cnae_principal?: string | null;
          cnaes_secundarios?: string[];
          cnpj?: string;
          criado_em?: string;
          criado_por?: string | null;
          escritorio_id?: string;
          id?: string;
          municipio?: string | null;
          natureza_juridica?: string | null;
          nome_fantasia?: string | null;
          optante_mei?: boolean | null;
          optante_simples?: boolean | null;
          origem_campos?: Json;
          razao_social?: string;
          referencia_base?: string | null;
          regime_atual?: Database["public"]["Enums"]["regime"];
          responsavel_id?: string | null;
          situacao?: Database["public"]["Enums"]["situacao_cadastral"] | null;
          uf?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "empresas_escritorio_id_fkey";
            columns: ["escritorio_id"];
            isOneToOne: false;
            referencedRelation: "escritorios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empresas_escritorio_id_responsavel_id_fkey";
            columns: ["escritorio_id", "responsavel_id"];
            isOneToOne: false;
            referencedRelation: "membros";
            referencedColumns: ["escritorio_id", "user_id"];
          },
        ];
      };
      escritorios: {
        Row: {
          cidade: string | null;
          cnpj: string;
          cor_relatorio: string;
          criado_em: string;
          email: string | null;
          id: string;
          logo_path: string | null;
          nome: string;
          telefone: string | null;
          uf: string | null;
        };
        Insert: {
          cidade?: string | null;
          cnpj: string;
          cor_relatorio?: string;
          criado_em?: string;
          email?: string | null;
          id?: string;
          logo_path?: string | null;
          nome: string;
          telefone?: string | null;
          uf?: string | null;
        };
        Update: {
          cidade?: string | null;
          cnpj?: string;
          cor_relatorio?: string;
          criado_em?: string;
          email?: string | null;
          id?: string;
          logo_path?: string | null;
          nome?: string;
          telefone?: string | null;
          uf?: string | null;
        };
        Relationships: [];
      };
      estabelecimentos: {
        Row: {
          cnpj: string;
          empresa_id: string;
          escritorio_id: string;
          id: string;
          municipio: string | null;
          situacao: Database["public"]["Enums"]["situacao_cadastral"] | null;
          tipo: string;
          uf: string | null;
        };
        Insert: {
          cnpj: string;
          empresa_id: string;
          escritorio_id: string;
          id?: string;
          municipio?: string | null;
          situacao?: Database["public"]["Enums"]["situacao_cadastral"] | null;
          tipo: string;
          uf?: string | null;
        };
        Update: {
          cnpj?: string;
          empresa_id?: string;
          escritorio_id?: string;
          id?: string;
          municipio?: string | null;
          situacao?: Database["public"]["Enums"]["situacao_cadastral"] | null;
          tipo?: string;
          uf?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "estabelecimentos_empresa_id_escritorio_id_fkey";
            columns: ["empresa_id", "escritorio_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id", "escritorio_id"];
          },
        ];
      };
      membros: {
        Row: {
          ativo: boolean;
          criado_em: string;
          escritorio_id: string;
          papel: Database["public"]["Enums"]["papel"];
          user_id: string;
        };
        Insert: {
          ativo?: boolean;
          criado_em?: string;
          escritorio_id: string;
          papel: Database["public"]["Enums"]["papel"];
          user_id: string;
        };
        Update: {
          ativo?: boolean;
          criado_em?: string;
          escritorio_id?: string;
          papel?: Database["public"]["Enums"]["papel"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "membros_escritorio_id_fkey";
            columns: ["escritorio_id"];
            isOneToOne: false;
            referencedRelation: "escritorios";
            referencedColumns: ["id"];
          },
        ];
      };
      perfis: {
        Row: {
          crc: string | null;
          criado_em: string;
          email: string;
          nome: string;
          user_id: string;
        };
        Insert: {
          crc?: string | null;
          criado_em?: string;
          email: string;
          nome?: string;
          user_id: string;
        };
        Update: {
          crc?: string | null;
          criado_em?: string;
          email?: string;
          nome?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      aceitar_convite: { Args: { p_token: string }; Returns: string };
      auditoria_hash: {
        Args: {
          p_alvo: string;
          p_anterior: string;
          p_detalhes: Json;
          p_empresa: string;
          p_escritorio: string;
          p_evento: string;
          p_ocorrido: string;
          p_seq: number;
          p_tipo: string;
          p_usuario: string;
        };
        Returns: string;
      };
      criar_convite: {
        Args: {
          p_email: string;
          p_escritorio: string;
          p_papel: Database["public"]["Enums"]["papel"];
        };
        Returns: string;
      };
      criar_escritorio: {
        Args: {
          p_cidade?: string;
          p_cnpj: string;
          p_nome: string;
          p_uf?: string;
        };
        Returns: string;
      };
      eh_membro: { Args: { p_escritorio: string }; Returns: boolean };
      mfa_ok: { Args: never; Returns: boolean };
      obter_convite: {
        Args: { p_token: string };
        Returns: {
          convidado_por: string;
          email: string;
          escritorio: string;
          expira_em: string;
          papel: Database["public"]["Enums"]["papel"];
          valido: boolean;
        }[];
      };
      papel_em: {
        Args: { p_escritorio: string };
        Returns: Database["public"]["Enums"]["papel"];
      };
      pertence: { Args: { p_escritorio: string }; Returns: boolean };
      registrar_evento: {
        Args: {
          p_alvo?: string;
          p_empresa?: string;
          p_escritorio: string;
          p_evento: string;
          p_tipo: string;
        };
        Returns: undefined;
      };
      tem_papel: {
        Args: {
          p_escritorio: string;
          p_papeis: Database["public"]["Enums"]["papel"][];
        };
        Returns: boolean;
      };
      verificar_cadeia_auditoria: {
        Args: { p_escritorio: string };
        Returns: {
          integra: boolean;
          primeira_falha: number;
          total: number;
        }[];
      };
    };
    Enums: {
      papel: "administrador" | "contador" | "analista" | "leitura";
      regime: "simples" | "presumido" | "real" | "mei" | "nao_sei";
      situacao_cadastral: "ativa" | "inapta" | "baixada" | "suspensa" | "nula";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      papel: ["administrador", "contador", "analista", "leitura"],
      regime: ["simples", "presumido", "real", "mei", "nao_sei"],
      situacao_cadastral: ["ativa", "inapta", "baixada", "suspensa", "nula"],
    },
  },
} as const;
