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
          slug_publico: string;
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
          slug_publico?: string;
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
          slug_publico?: string;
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
          exige_troca_senha: boolean;
          nome: string;
          user_id: string;
        };
        Insert: {
          crc?: string | null;
          criado_em?: string;
          email: string;
          exige_troca_senha?: boolean;
          nome?: string;
          user_id: string;
        };
        Update: {
          crc?: string | null;
          criado_em?: string;
          email?: string;
          exige_troca_senha?: boolean;
          nome?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      cnpj_base: {
        Row: {
          cnpj: string;
          razao_social: string;
          nome_fantasia: string | null;
          situacao: "ativa" | "inapta" | "baixada" | "suspensa" | "nula";
          cnae_principal: string | null;
          cnaes_secundarios: string[];
          natureza_juridica: string | null;
          municipio: string | null;
          uf: string | null;
          optante_simples: boolean | null;
          optante_mei: boolean | null;
          abertura: string | null;
          data_referencia: string;
          atualizado_em: string;
        };
        Insert: {
          cnpj: string;
          razao_social: string;
          nome_fantasia?: string | null;
          situacao: "ativa" | "inapta" | "baixada" | "suspensa" | "nula";
          cnae_principal?: string | null;
          cnaes_secundarios?: string[];
          natureza_juridica?: string | null;
          municipio?: string | null;
          uf?: string | null;
          optante_simples?: boolean | null;
          optante_mei?: boolean | null;
          abertura?: string | null;
          data_referencia: string;
          atualizado_em?: string;
        };
        Update: {
          cnpj?: string;
          razao_social?: string;
          nome_fantasia?: string | null;
          situacao?: "ativa" | "inapta" | "baixada" | "suspensa" | "nula";
          cnae_principal?: string | null;
          cnaes_secundarios?: string[];
          natureza_juridica?: string | null;
          municipio?: string | null;
          uf?: string | null;
          optante_simples?: boolean | null;
          optante_mei?: boolean | null;
          abertura?: string | null;
          data_referencia?: string;
          atualizado_em?: string;
        };
        Relationships: [];
      };
      regras: {
        Row: {
          id: string;
          nome: string;
          tributo: string;
          regime: string;
          escopo: Json;
          vigente_de: string;
          vigente_ate: string | null;
          status: "proposta" | "em_revisao" | "aprovada" | "rejeitada" | "substituida";
          formula: string;
          parametros: Json;
          fonte_id: string | null;
          proposta_por: string | null;
          aprovada_por: string | null;
          aprovada_em: string | null;
          comentario: string | null;
          criado_em: string;
          atualizado_em: string;
        };
        Insert: {
          id?: string;
          nome: string;
          tributo: string;
          regime: string;
          escopo?: Json;
          vigente_de: string;
          vigente_ate?: string | null;
          status?: "proposta" | "em_revisao" | "aprovada" | "rejeitada" | "substituida";
          formula: string;
          parametros?: Json;
          fonte_id?: string | null;
          proposta_por?: string | null;
          aprovada_por?: string | null;
          aprovada_em?: string | null;
          comentario?: string | null;
          criado_em?: string;
          atualizado_em?: string;
        };
        Update: {
          id?: string;
          nome?: string;
          tributo?: string;
          regime?: string;
          escopo?: Json;
          vigente_de?: string;
          vigente_ate?: string | null;
          status?: "proposta" | "em_revisao" | "aprovada" | "rejeitada" | "substituida";
          formula?: string;
          parametros?: Json;
          fonte_id?: string | null;
          proposta_por?: string | null;
          aprovada_por?: string | null;
          aprovada_em?: string | null;
          comentario?: string | null;
          criado_em?: string;
          atualizado_em?: string;
        };
        Relationships: [];
      };
      fontes_legais: {
        Row: {
          id: string;
          nome: string;
          norma: string;
          artigo: string | null;
          url: string | null;
          arquivo_path: string | null;
          trecho: string | null;
          consultado_em: string;
          criado_em: string;
        };
        Insert: {
          id?: string;
          nome: string;
          norma: string;
          artigo?: string | null;
          url?: string | null;
          arquivo_path?: string | null;
          trecho?: string | null;
          consultado_em?: string;
          criado_em?: string;
        };
        Update: {
          id?: string;
          nome?: string;
          norma?: string;
          artigo?: string | null;
          url?: string | null;
          arquivo_path?: string | null;
          trecho?: string | null;
          consultado_em?: string;
          criado_em?: string;
        };
        Relationships: [];
      };
      regra_versoes: {
        Row: {
          id: string;
          regra_id: string;
          versao: number;
          parametros: Json;
          vigencia: Json;
          casos_teste: Json;
          valido: boolean;
          aprovado_por: string | null;
          aprovado_em: string | null;
          criado_em: string;
        };
        Insert: {
          id?: string;
          regra_id: string;
          versao: number;
          parametros: Json;
          vigencia: Json;
          casos_teste?: Json;
          valido?: boolean;
          aprovado_por?: string | null;
          aprovado_em?: string | null;
          criado_em?: string;
        };
        Update: {
          id?: string;
          regra_id?: string;
          versao?: number;
          parametros?: Json;
          vigencia?: Json;
          casos_teste?: Json;
          valido?: boolean;
          aprovado_por?: string | null;
          aprovado_em?: string | null;
          criado_em?: string;
        };
        Relationships: [];
      };
      diagnosticos: {
        Row: {
          id: string;
          escritorio_id: string;
          empresa_id: string;
          responsavel_id: string | null;
          status:
            | "rascunho"
            | "aguardando_dados"
            | "pronto_calcular"
            | "calculado"
            | "em_revisao"
            | "aprovado"
            | "rejeitado"
            | "arquivado";
          versao_atual: number;
          versao_regras: string | null;
          versao_motor: string | null;
          criado_por: string | null;
          criado_em: string;
          atualizado_em: string;
        };
        Insert: {
          id?: string;
          escritorio_id: string;
          empresa_id: string;
          responsavel_id?: string | null;
          status?:
            | "rascunho"
            | "aguardando_dados"
            | "pronto_calcular"
            | "calculado"
            | "em_revisao"
            | "aprovado"
            | "rejeitado"
            | "arquivado";
          versao_atual?: number;
          versao_regras?: string | null;
          versao_motor?: string | null;
          criado_por?: string | null;
          criado_em?: string;
          atualizado_em?: string;
        };
        Update: {
          id?: string;
          escritorio_id?: string;
          empresa_id?: string;
          responsavel_id?: string | null;
          status?:
            | "rascunho"
            | "aguardando_dados"
            | "pronto_calcular"
            | "calculado"
            | "em_revisao"
            | "aprovado"
            | "rejeitado"
            | "arquivado";
          versao_atual?: number;
          versao_regras?: string | null;
          versao_motor?: string | null;
          criado_por?: string | null;
          criado_em?: string;
          atualizado_em?: string;
        };
        Relationships: [];
      };
      dados_informados: {
        Row: {
          id: string;
          escritorio_id: string;
          diagnostico_id: string;
          versao: number;
          campo: string;
          valor: Json;
          periodo: string | null;
          origem: "base_cnpj" | "usuario" | "documento" | "ia";
          qualidade: "confirmado" | "estimado" | "declarado" | "desconhecido";
          autor_id: string | null;
          criado_em: string;
        };
        Insert: {
          id?: string;
          escritorio_id: string;
          diagnostico_id: string;
          versao: number;
          campo: string;
          valor: Json;
          periodo?: string | null;
          origem: "base_cnpj" | "usuario" | "documento" | "ia";
          qualidade?: "confirmado" | "estimado" | "declarado" | "desconhecido";
          autor_id?: string | null;
          criado_em?: string;
        };
        Update: {
          id?: string;
          escritorio_id?: string;
          diagnostico_id?: string;
          versao?: number;
          campo?: string;
          valor?: Json;
          periodo?: string | null;
          origem?: "base_cnpj" | "usuario" | "documento" | "ia";
          qualidade?: "confirmado" | "estimado" | "declarado" | "desconhecido";
          autor_id?: string | null;
          criado_em?: string;
        };
        Relationships: [];
      };
      lacunas: {
        Row: {
          id: string;
          escritorio_id: string;
          diagnostico_id: string;
          versao: number;
          campo: string;
          pergunta: string;
          motivo: string | null;
          impacto: string | null;
          regimes: string[];
          status: "aberta" | "respondida" | "ausente";
          resposta: Json | null;
          respondida_por: string | null;
          respondida_em: string | null;
        };
        Insert: {
          id?: string;
          escritorio_id: string;
          diagnostico_id: string;
          versao: number;
          campo: string;
          pergunta: string;
          motivo?: string | null;
          impacto?: string | null;
          regimes?: string[];
          status?: "aberta" | "respondida" | "ausente";
          resposta?: Json | null;
          respondida_por?: string | null;
          respondida_em?: string | null;
        };
        Update: {
          id?: string;
          escritorio_id?: string;
          diagnostico_id?: string;
          versao?: number;
          campo?: string;
          pergunta?: string;
          motivo?: string | null;
          impacto?: string | null;
          regimes?: string[];
          status?: "aberta" | "respondida" | "ausente";
          resposta?: Json | null;
          respondida_por?: string | null;
          respondida_em?: string | null;
        };
        Relationships: [];
      };
      calculos: {
        Row: {
          id: string;
          escritorio_id: string;
          diagnostico_id: string;
          versao: number;
          motor_versao: string;
          entradas: Json;
          intermediarios: Json;
          memoria: Json;
          resultado: Json;
          regras_versoes: Json;
          hash: string;
          criado_por: string | null;
          criado_em: string;
        };
        Insert: {
          id?: string;
          escritorio_id: string;
          diagnostico_id: string;
          versao: number;
          motor_versao: string;
          entradas: Json;
          intermediarios?: Json;
          memoria?: Json;
          resultado: Json;
          regras_versoes: Json;
          hash: string;
          criado_por?: string | null;
          criado_em?: string;
        };
        Update: {
          id?: string;
          escritorio_id?: string;
          diagnostico_id?: string;
          versao?: number;
          motor_versao?: string;
          entradas?: Json;
          intermediarios?: Json;
          memoria?: Json;
          resultado?: Json;
          regras_versoes?: Json;
          hash?: string;
          criado_por?: string | null;
          criado_em?: string;
        };
        Relationships: [];
      };
      comparacoes: {
        Row: {
          id: string;
          escritorio_id: string;
          calculo_id: string;
          regime: string;
          resultado: "A" | "B" | "C";
          tributos_mensais: number | null;
          tributos_anuais: number | null;
          aliquota_efetiva: number | null;
          faltando: string[];
          riscos: string[];
          sensibilidade: Json;
        };
        Insert: {
          id?: string;
          escritorio_id: string;
          calculo_id: string;
          regime: string;
          resultado: "A" | "B" | "C";
          tributos_mensais?: number | null;
          tributos_anuais?: number | null;
          aliquota_efetiva?: number | null;
          faltando?: string[];
          riscos?: string[];
          sensibilidade?: Json;
        };
        Update: {
          id?: string;
          escritorio_id?: string;
          calculo_id?: string;
          regime?: string;
          resultado?: "A" | "B" | "C";
          tributos_mensais?: number | null;
          tributos_anuais?: number | null;
          aliquota_efetiva?: number | null;
          faltando?: string[];
          riscos?: string[];
          sensibilidade?: Json;
        };
        Relationships: [];
      };
      aprovacoes: {
        Row: {
          id: string;
          escritorio_id: string;
          diagnostico_id: string;
          versao: number;
          decisao: "aprovar" | "ajustes" | "rejeitar";
          comentario: string | null;
          aprovado_por: string;
          criado_em: string;
        };
        Insert: {
          id?: string;
          escritorio_id: string;
          diagnostico_id: string;
          versao: number;
          decisao: "aprovar" | "ajustes" | "rejeitar";
          comentario?: string | null;
          aprovado_por: string;
          criado_em?: string;
        };
        Update: {
          id?: string;
          escritorio_id?: string;
          diagnostico_id?: string;
          versao?: number;
          decisao?: "aprovar" | "ajustes" | "rejeitar";
          comentario?: string | null;
          aprovado_por?: string;
          criado_em?: string;
        };
        Relationships: [];
      };
      relatorios: {
        Row: {
          id: string;
          escritorio_id: string;
          diagnostico_id: string;
          versao: number;
          tipo: "resumo" | "tecnico";
          identificador: string;
          arquivo_path: string | null;
          hash: string | null;
          criado_por: string | null;
          criado_em: string;
        };
        Insert: {
          id?: string;
          escritorio_id: string;
          diagnostico_id: string;
          versao: number;
          tipo: "resumo" | "tecnico";
          identificador: string;
          arquivo_path?: string | null;
          hash?: string | null;
          criado_por?: string | null;
          criado_em?: string;
        };
        Update: {
          id?: string;
          escritorio_id?: string;
          diagnostico_id?: string;
          versao?: number;
          tipo?: "resumo" | "tecnico";
          identificador?: string;
          arquivo_path?: string | null;
          hash?: string | null;
          criado_por?: string | null;
          criado_em?: string;
        };
        Relationships: [];
      };
      jobs: {
        Row: {
          id: string;
          escritorio_id: string;
          tipo: string;
          status: "pendente" | "processando" | "concluido" | "falhou";
          progresso: number;
          entrada: Json;
          resultado: Json | null;
          erro: string | null;
          tentativas: number;
          criado_por: string | null;
          criado_em: string;
          atualizado_em: string;
        };
        Insert: {
          id?: string;
          escritorio_id: string;
          tipo: string;
          status?: "pendente" | "processando" | "concluido" | "falhou";
          progresso?: number;
          entrada?: Json;
          resultado?: Json | null;
          erro?: string | null;
          tentativas?: number;
          criado_por?: string | null;
          criado_em?: string;
          atualizado_em?: string;
        };
        Update: {
          id?: string;
          escritorio_id?: string;
          tipo?: string;
          status?: "pendente" | "processando" | "concluido" | "falhou";
          progresso?: number;
          entrada?: Json;
          resultado?: Json | null;
          erro?: string | null;
          tentativas?: number;
          criado_por?: string | null;
          criado_em?: string;
          atualizado_em?: string;
        };
        Relationships: [];
      };
      leads: {
        Row: {
          abertura: string | null;
          atualizado_em: string;
          cnae_principal: string | null;
          cnpj: string;
          consentimento_em: string;
          consentimento_versao: string;
          criado_em: string;
          diagnostico_id: string | null;
          distribuido_em: string | null;
          distribuido_por: string | null;
          email: string;
          etapa: string;
          empresa_id: string | null;
          escritorio_id: string | null;
          expira_em: string | null;
          faturamento_declarado: number;
          id: string;
          municipio: string | null;
          nome_contato: string;
          nome_fantasia: string;
          optante_mei: boolean | null;
          optante_simples: boolean | null;
          periodo_fim: string;
          periodo_inicio: string;
          razao_social: string;
          responsavel_id: string | null;
          regime_atual: Database["public"]["Enums"]["regime"];
          situacao: Database["public"]["Enums"]["situacao_cadastral"] | null;
          telefone: string;
          uf: string | null;
        };
        Insert: {
          abertura?: string | null;
          atualizado_em?: string;
          cnae_principal?: string | null;
          cnpj: string;
          consentimento_em: string;
          consentimento_versao: string;
          criado_em?: string;
          diagnostico_id?: string | null;
          distribuido_em?: string | null;
          distribuido_por?: string | null;
          email: string;
          etapa?: string;
          empresa_id?: string | null;
          escritorio_id?: string | null;
          expira_em?: string | null;
          faturamento_declarado: number;
          id?: string;
          municipio?: string | null;
          nome_contato: string;
          nome_fantasia?: string;
          optante_mei?: boolean | null;
          optante_simples?: boolean | null;
          periodo_fim: string;
          periodo_inicio: string;
          razao_social: string;
          responsavel_id?: string | null;
          regime_atual?: Database["public"]["Enums"]["regime"];
          situacao?: Database["public"]["Enums"]["situacao_cadastral"] | null;
          telefone: string;
          uf?: string | null;
        };
        Update: {
          abertura?: string | null;
          atualizado_em?: string;
          cnae_principal?: string | null;
          cnpj?: string;
          consentimento_em?: string;
          consentimento_versao?: string;
          criado_em?: string;
          diagnostico_id?: string | null;
          distribuido_em?: string | null;
          distribuido_por?: string | null;
          email?: string;
          etapa?: string;
          empresa_id?: string | null;
          escritorio_id?: string | null;
          expira_em?: string | null;
          faturamento_declarado?: number;
          id?: string;
          municipio?: string | null;
          nome_contato?: string;
          nome_fantasia?: string;
          optante_mei?: boolean | null;
          optante_simples?: boolean | null;
          periodo_fim?: string;
          periodo_inicio?: string;
          razao_social?: string;
          responsavel_id?: string | null;
          regime_atual?: Database["public"]["Enums"]["regime"];
          situacao?: Database["public"]["Enums"]["situacao_cadastral"] | null;
          telefone?: string;
          uf?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "leads_escritorio_id_fkey";
            columns: ["escritorio_id"];
            isOneToOne: false;
            referencedRelation: "escritorios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_diagnostico_id_fkey";
            columns: ["diagnostico_id"];
            isOneToOne: false;
            referencedRelation: "diagnosticos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      leads_eventos: {
        Row: {
          criado_em: string;
          detalhes: Json;
          escritorio_id: string | null;
          id: string;
          lead_id: string;
          tipo: string;
          usuario_id: string | null;
        };
        Insert: {
          criado_em?: string;
          detalhes?: Json;
          escritorio_id?: string | null;
          id?: string;
          lead_id: string;
          tipo: string;
          usuario_id?: string | null;
        };
        Update: {
          criado_em?: string;
          detalhes?: Json;
          escritorio_id?: string | null;
          id?: string;
          lead_id?: string;
          tipo?: string;
          usuario_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "leads_eventos_escritorio_id_fkey";
            columns: ["escritorio_id"];
            isOneToOne: false;
            referencedRelation: "escritorios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_eventos_lead_id_fkey";
            columns: ["lead_id"];
            isOneToOne: false;
            referencedRelation: "leads";
            referencedColumns: ["id"];
          },
        ];
      };
      administradores_sistema: {
        Row: {
          criado_em: string;
          exige_troca_senha: boolean;
          user_id: string;
        };
        Insert: {
          criado_em?: string;
          exige_troca_senha?: boolean;
          user_id: string;
        };
        Update: {
          criado_em?: string;
          exige_troca_senha?: boolean;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      atribuir_lead_global: {
        Args: { p_escritorio_id: string; p_lead_id: string; p_responsavel_id: string };
        Returns: undefined;
      };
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
      completar_cadastro_escritorio: {
        Args: {
          p_cidade: string;
          p_cnpj: string;
          p_crc?: string | null;
          p_email: string;
          p_nome: string;
          p_nome_usuario: string;
          p_telefone: string;
          p_uf: string;
        };
        Returns: string;
      };
      converter_lead: { Args: { p_lead_id: string }; Returns: Json };
      expurgar_leads_expirados: { Args: never; Returns: number };
      permitir_tentativa_captacao: { Args: { p_ip_hash: string }; Returns: boolean };
      preparar_envio_whatsapp_lead: { Args: { p_lead_id: string }; Returns: Json };
      resumo_master_global: { Args: never; Returns: Json };
      bootstrap_admin_sistema: { Args: { p_user_id: string }; Returns: undefined };
      admin_sistema_pode_operar: { Args: never; Returns: boolean };
      eh_admin_sistema: { Args: never; Returns: boolean };
      eh_membro: { Args: { p_escritorio: string }; Returns: boolean };
      mfa_ok: { Args: never; Returns: boolean };
      precisa_trocar_senha: { Args: never; Returns: boolean };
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
      status_diagnostico:
        | "rascunho"
        | "aguardando_dados"
        | "pronto_calcular"
        | "calculado"
        | "em_revisao"
        | "aprovado"
        | "rejeitado"
        | "arquivado";
      status_regra: "proposta" | "em_revisao" | "aprovada" | "rejeitada" | "substituida";
      qualidade_dado: "confirmado" | "estimado" | "declarado" | "desconhecido";
      status_lacuna: "aberta" | "respondida" | "ausente";
      resultado_regime: "A" | "B" | "C";
      status_job: "pendente" | "processando" | "concluido" | "falhou";
      tipo_relatorio: "resumo" | "tecnico";
      origem_dado: "base_cnpj" | "usuario" | "documento" | "ia";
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
