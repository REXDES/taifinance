export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      account_groups: {
        Row: {
          color: string
          company_id: string
          created_at: string
          description: string | null
          id: string
          name: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          type?: string
          updated_at?: string
        }
        Update: {
          color?: string
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_groups_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          color: string
          company_id: string
          created_at: string
          current_balance: number
          description: string | null
          group_id: string | null
          id: string
          initial_balance: number
          is_active: boolean
          is_mirror: boolean
          name: string
          reconciliation_tolerance: number
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          company_id: string
          created_at?: string
          current_balance?: number
          description?: string | null
          group_id?: string | null
          id?: string
          initial_balance?: number
          is_active?: boolean
          is_mirror?: boolean
          name: string
          reconciliation_tolerance?: number
          source?: string
          updated_at?: string
        }
        Update: {
          color?: string
          company_id?: string
          created_at?: string
          current_balance?: number
          description?: string | null
          group_id?: string | null
          id?: string
          initial_balance?: number
          is_active?: boolean
          is_mirror?: boolean
          name?: string
          reconciliation_tolerance?: number
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "account_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          company_id: string | null
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          company_id?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
          user_id: string
        }
        Update: {
          action?: string
          company_id?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_connections: {
        Row: {
          account_id: string | null
          account_number: string | null
          agency: string | null
          client_id: string
          client_secret: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          last_sync_at: string | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          account_number?: string | null
          agency?: string | null
          client_id: string
          client_secret: string
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          last_sync_at?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          account_number?: string | null
          agency?: string | null
          client_id?: string
          client_secret?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          last_sync_at?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_connections_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      cappta_charges: {
        Row: {
          amount: number
          boleto_barcode: string | null
          boleto_digitable_line: string | null
          boleto_our_number: string | null
          boleto_url: string | null
          canceled_at: string | null
          cappta_charge_id: string | null
          charge_type: string
          company_id: string
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          last_sync_at: string | null
          linked_payable_id: string | null
          linked_transaction_id: string | null
          merchant_id: string | null
          paid_at: string | null
          payer_document: string | null
          payer_email: string | null
          payer_name: string | null
          payer_phone: string | null
          payment_url: string | null
          pix_copy_paste: string | null
          pix_qrcode: string | null
          provider_status: string | null
          raw_payload: Json | null
          status: string
          sync_error: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          boleto_barcode?: string | null
          boleto_digitable_line?: string | null
          boleto_our_number?: string | null
          boleto_url?: string | null
          canceled_at?: string | null
          cappta_charge_id?: string | null
          charge_type: string
          company_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          last_sync_at?: string | null
          linked_payable_id?: string | null
          linked_transaction_id?: string | null
          merchant_id?: string | null
          paid_at?: string | null
          payer_document?: string | null
          payer_email?: string | null
          payer_name?: string | null
          payer_phone?: string | null
          payment_url?: string | null
          pix_copy_paste?: string | null
          pix_qrcode?: string | null
          provider_status?: string | null
          raw_payload?: Json | null
          status?: string
          sync_error?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          boleto_barcode?: string | null
          boleto_digitable_line?: string | null
          boleto_our_number?: string | null
          boleto_url?: string | null
          canceled_at?: string | null
          cappta_charge_id?: string | null
          charge_type?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          last_sync_at?: string | null
          linked_payable_id?: string | null
          linked_transaction_id?: string | null
          merchant_id?: string | null
          paid_at?: string | null
          payer_document?: string | null
          payer_email?: string | null
          payer_name?: string | null
          payer_phone?: string | null
          payment_url?: string | null
          pix_copy_paste?: string | null
          pix_qrcode?: string | null
          provider_status?: string | null
          raw_payload?: Json | null
          status?: string
          sync_error?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cappta_charges_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cappta_charges_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "cappta_merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      cappta_merchants: {
        Row: {
          address_city: string | null
          address_complement: string | null
          address_neighborhood: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          address_zip: string | null
          bank_account: string | null
          bank_account_digit: string | null
          bank_agency: string | null
          bank_code: string | null
          cappta_merchant_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          document: string
          document_type: string
          email: string | null
          id: string
          legal_name: string
          phone: string | null
          plan_id: string | null
          raw_payload: Json | null
          status: string
          trade_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          bank_account?: string | null
          bank_account_digit?: string | null
          bank_agency?: string | null
          bank_code?: string | null
          cappta_merchant_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          document: string
          document_type?: string
          email?: string | null
          id?: string
          legal_name: string
          phone?: string | null
          plan_id?: string | null
          raw_payload?: Json | null
          status?: string
          trade_name?: string | null
          updated_at?: string
        }
        Update: {
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          bank_account?: string | null
          bank_account_digit?: string | null
          bank_agency?: string | null
          bank_code?: string | null
          cappta_merchant_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          document?: string
          document_type?: string
          email?: string | null
          id?: string
          legal_name?: string
          phone?: string | null
          plan_id?: string | null
          raw_payload?: Json | null
          status?: string
          trade_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cappta_merchants_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      cappta_plans: {
        Row: {
          cappta_plan_id: string | null
          company_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          rates: NonNullable<Json>
          raw_payload: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cappta_plan_id?: string | null
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          rates?: NonNullable<Json>
          raw_payload?: Json | null
          updated_at?: string
        }
        Update: {
          cappta_plan_id?: string | null
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          rates?: NonNullable<Json>
          raw_payload?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cappta_plans_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      cappta_settlements: {
        Row: {
          cappta_settlement_id: string | null
          company_id: string
          created_at: string
          fee_amount: number
          gross_amount: number
          id: string
          merchant_id: string | null
          net_amount: number
          raw_payload: Json | null
          settlement_date: string
          status: string
          transactions_count: number | null
        }
        ComputedFields: never
        Insert: {
          cappta_settlement_id?: string | null
          company_id: string
          created_at?: string
          fee_amount?: number
          gross_amount?: number
          id?: string
          merchant_id?: string | null
          net_amount?: number
          raw_payload?: Json | null
          settlement_date: string
          status?: string
          transactions_count?: number | null
        }
        Update: {
          cappta_settlement_id?: string | null
          company_id?: string
          created_at?: string
          fee_amount?: number
          gross_amount?: number
          id?: string
          merchant_id?: string | null
          net_amount?: number
          raw_payload?: Json | null
          settlement_date?: string
          status?: string
          transactions_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cappta_settlements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cappta_settlements_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "cappta_merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      cappta_terminals: {
        Row: {
          activated_at: string | null
          brand: string | null
          cappta_terminal_id: string | null
          company_id: string
          created_at: string
          id: string
          logic_number: string | null
          merchant_id: string | null
          model: string | null
          raw_payload: Json | null
          serial_number: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          brand?: string | null
          cappta_terminal_id?: string | null
          company_id: string
          created_at?: string
          id?: string
          logic_number?: string | null
          merchant_id?: string | null
          model?: string | null
          raw_payload?: Json | null
          serial_number?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          activated_at?: string | null
          brand?: string | null
          cappta_terminal_id?: string | null
          company_id?: string
          created_at?: string
          id?: string
          logic_number?: string | null
          merchant_id?: string | null
          model?: string | null
          raw_payload?: Json | null
          serial_number?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cappta_terminals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cappta_terminals_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "cappta_merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      cappta_transactions: {
        Row: {
          authorization_code: string | null
          brand: string | null
          cappta_transaction_id: string | null
          captured_at: string | null
          company_id: string
          created_at: string
          fee_amount: number
          gross_amount: number
          id: string
          installments: number | null
          linked_transaction_id: string | null
          merchant_id: string | null
          net_amount: number
          nsu: string | null
          product: string | null
          raw_payload: Json | null
          settlement_date: string | null
          status: string
          terminal_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          authorization_code?: string | null
          brand?: string | null
          cappta_transaction_id?: string | null
          captured_at?: string | null
          company_id: string
          created_at?: string
          fee_amount?: number
          gross_amount?: number
          id?: string
          installments?: number | null
          linked_transaction_id?: string | null
          merchant_id?: string | null
          net_amount?: number
          nsu?: string | null
          product?: string | null
          raw_payload?: Json | null
          settlement_date?: string | null
          status?: string
          terminal_id?: string | null
          updated_at?: string
        }
        Update: {
          authorization_code?: string | null
          brand?: string | null
          cappta_transaction_id?: string | null
          captured_at?: string | null
          company_id?: string
          created_at?: string
          fee_amount?: number
          gross_amount?: number
          id?: string
          installments?: number | null
          linked_transaction_id?: string | null
          merchant_id?: string | null
          net_amount?: number
          nsu?: string | null
          product?: string | null
          raw_payload?: Json | null
          settlement_date?: string | null
          status?: string
          terminal_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cappta_transactions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cappta_transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "cappta_merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cappta_transactions_terminal_id_fkey"
            columns: ["terminal_id"]
            isOneToOne: false
            referencedRelation: "cappta_terminals"
            referencedColumns: ["id"]
          },
        ]
      }
      cappta_webhook_events: {
        Row: {
          company_id: string | null
          error: string | null
          event_id: string | null
          event_type: string
          id: string
          payload: NonNullable<Json>
          processed: boolean
          processed_at: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          error?: string | null
          event_id?: string | null
          event_type: string
          id?: string
          payload: NonNullable<Json>
          processed?: boolean
          processed_at?: string | null
          received_at?: string
        }
        Update: {
          company_id?: string | null
          error?: string | null
          event_id?: string | null
          event_type?: string
          id?: string
          payload?: NonNullable<Json>
          processed?: boolean
          processed_at?: string | null
          received_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cappta_webhook_events_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      clients_suppliers: {
        Row: {
          bank_account: string | null
          bank_branch: string | null
          bank_name: string | null
          biometry_similarity_score: number | null
          biometry_verified_at: string | null
          company_id: string
          created_at: string
          created_by: string | null
          doc_back_url: string | null
          doc_front_url: string | null
          document: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          pix_key: string | null
          pix_key_type: string | null
          selfie_url: string | null
          type: string
          updated_at: string
          whatsapp_phone: string | null
        }
        ComputedFields: never
        Insert: {
          bank_account?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          biometry_similarity_score?: number | null
          biometry_verified_at?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          doc_back_url?: string | null
          doc_front_url?: string | null
          document?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          selfie_url?: string | null
          type: string
          updated_at?: string
          whatsapp_phone?: string | null
        }
        Update: {
          bank_account?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          biometry_similarity_score?: number | null
          biometry_verified_at?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          doc_back_url?: string | null
          doc_front_url?: string | null
          document?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          selfie_url?: string | null
          type?: string
          updated_at?: string
          whatsapp_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_suppliers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          address: string | null
          anticipation_module_enabled: boolean
          bank_digital_module_enabled: boolean
          city: string | null
          cnpj: string | null
          color: string
          created_at: string
          created_by: string | null
          credit_module_enabled: boolean
          email: string | null
          fantasy_name: string | null
          finance_module_enabled: boolean
          id: string
          is_financiador: boolean
          machines_module_enabled: boolean
          name: string
          necta_account_id: string | null
          necta_credentials_at: string | null
          necta_mirror_enabled: boolean
          necta_seller_id: string | null
          payments_module_enabled: boolean
          phone: string | null
          pix_city: string | null
          pix_holder_name: string | null
          pix_key: string | null
          pix_key_type: string | null
          state: string | null
          updated_at: string
          whatsapp_notify_days_before: number[]
          whatsapp_notify_enabled: boolean
          whatsapp_notify_time: string
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          anticipation_module_enabled?: boolean
          bank_digital_module_enabled?: boolean
          city?: string | null
          cnpj?: string | null
          color?: string
          created_at?: string
          created_by?: string | null
          credit_module_enabled?: boolean
          email?: string | null
          fantasy_name?: string | null
          finance_module_enabled?: boolean
          id?: string
          is_financiador?: boolean
          machines_module_enabled?: boolean
          name: string
          necta_account_id?: string | null
          necta_credentials_at?: string | null
          necta_mirror_enabled?: boolean
          necta_seller_id?: string | null
          payments_module_enabled?: boolean
          phone?: string | null
          pix_city?: string | null
          pix_holder_name?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          state?: string | null
          updated_at?: string
          whatsapp_notify_days_before?: number[]
          whatsapp_notify_enabled?: boolean
          whatsapp_notify_time?: string
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          anticipation_module_enabled?: boolean
          bank_digital_module_enabled?: boolean
          city?: string | null
          cnpj?: string | null
          color?: string
          created_at?: string
          created_by?: string | null
          credit_module_enabled?: boolean
          email?: string | null
          fantasy_name?: string | null
          finance_module_enabled?: boolean
          id?: string
          is_financiador?: boolean
          machines_module_enabled?: boolean
          name?: string
          necta_account_id?: string | null
          necta_credentials_at?: string | null
          necta_mirror_enabled?: boolean
          necta_seller_id?: string | null
          payments_module_enabled?: boolean
          phone?: string | null
          pix_city?: string | null
          pix_holder_name?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          state?: string | null
          updated_at?: string
          whatsapp_notify_days_before?: number[]
          whatsapp_notify_enabled?: boolean
          whatsapp_notify_time?: string
          zip_code?: string | null
        }
        Relationships: []
      }
      credit_applications: {
        Row: {
          approved_limit: number | null
          bureau_analysis: Json | null
          classification: string | null
          client_supplier_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          current_step: number
          decision: string | null
          decision_reason: string | null
          documento: string
          id: string
          nome: string | null
          probabilidade_inadimplencia: number | null
          qualification_draft: Json | null
          score: number | null
          simulation: Json | null
          status: string
          texto_score_bucket: string | null
          tipo_documento: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_limit?: number | null
          bureau_analysis?: Json | null
          classification?: string | null
          client_supplier_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          current_step?: number
          decision?: string | null
          decision_reason?: string | null
          documento: string
          id?: string
          nome?: string | null
          probabilidade_inadimplencia?: number | null
          qualification_draft?: Json | null
          score?: number | null
          simulation?: Json | null
          status?: string
          texto_score_bucket?: string | null
          tipo_documento: string
          updated_at?: string
        }
        Update: {
          approved_limit?: number | null
          bureau_analysis?: Json | null
          classification?: string | null
          client_supplier_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          current_step?: number
          decision?: string | null
          decision_reason?: string | null
          documento?: string
          id?: string
          nome?: string | null
          probabilidade_inadimplencia?: number | null
          qualification_draft?: Json | null
          score?: number | null
          simulation?: Json | null
          status?: string
          texto_score_bucket?: string | null
          tipo_documento?: string
          updated_at?: string
        }
        Relationships: []
      }
      credit_biometry: {
        Row: {
          ai_analysis: Json | null
          application_id: string
          company_id: string
          completed_at: string | null
          created_at: string
          doc_back_url: string | null
          doc_front_url: string | null
          id: string
          link_sent_at: string | null
          liveness_passed: boolean | null
          ocr_data: Json | null
          public_token: string
          rejection_reason: string | null
          selfie_url: string | null
          similarity_score: number | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_analysis?: Json | null
          application_id: string
          company_id: string
          completed_at?: string | null
          created_at?: string
          doc_back_url?: string | null
          doc_front_url?: string | null
          id?: string
          link_sent_at?: string | null
          liveness_passed?: boolean | null
          ocr_data?: Json | null
          public_token?: string
          rejection_reason?: string | null
          selfie_url?: string | null
          similarity_score?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          ai_analysis?: Json | null
          application_id?: string
          company_id?: string
          completed_at?: string | null
          created_at?: string
          doc_back_url?: string | null
          doc_front_url?: string | null
          id?: string
          link_sent_at?: string | null
          liveness_passed?: boolean | null
          ocr_data?: Json | null
          public_token?: string
          rejection_reason?: string | null
          selfie_url?: string | null
          similarity_score?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_biometry_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "credit_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_consultations: {
        Row: {
          application_id: string | null
          approved_limit: number | null
          bureau_analysis: Json | null
          classification: string | null
          company_id: string
          consulted_by: string | null
          created_at: string
          decision: string | null
          decision_reason: string | null
          documento: string
          id: string
          pdf_data: string | null
          provider: string
          raw_response: Json | null
          score: number | null
          summary: Json | null
        }
        ComputedFields: never
        Insert: {
          application_id?: string | null
          approved_limit?: number | null
          bureau_analysis?: Json | null
          classification?: string | null
          company_id: string
          consulted_by?: string | null
          created_at?: string
          decision?: string | null
          decision_reason?: string | null
          documento: string
          id?: string
          pdf_data?: string | null
          provider?: string
          raw_response?: Json | null
          score?: number | null
          summary?: Json | null
        }
        Update: {
          application_id?: string | null
          approved_limit?: number | null
          bureau_analysis?: Json | null
          classification?: string | null
          company_id?: string
          consulted_by?: string | null
          created_at?: string
          decision?: string | null
          decision_reason?: string | null
          documento?: string
          id?: string
          pdf_data?: string | null
          provider?: string
          raw_response?: Json | null
          score?: number | null
          summary?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_consultations_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "credit_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_contracts: {
        Row: {
          application_id: string
          client_supplier_id: string | null
          company_id: string
          contract_file_name: string | null
          contract_file_url: string | null
          contract_status: string
          created_at: string
          created_by: string | null
          description: string
          first_due_date: string
          id: string
          invoice_name: string | null
          invoice_url: string | null
          juros_mensal_pct: number
          num_parcelas: number
          parcela_amount: number
          pdf_url: string | null
          principal_amount: number
          total_amount: number
          updated_at: string
          whatsapp_accepted_at: string | null
          whatsapp_accepted_ip: string | null
        }
        ComputedFields: never
        Insert: {
          application_id: string
          client_supplier_id?: string | null
          company_id: string
          contract_file_name?: string | null
          contract_file_url?: string | null
          contract_status?: string
          created_at?: string
          created_by?: string | null
          description: string
          first_due_date: string
          id?: string
          invoice_name?: string | null
          invoice_url?: string | null
          juros_mensal_pct: number
          num_parcelas: number
          parcela_amount: number
          pdf_url?: string | null
          principal_amount: number
          total_amount: number
          updated_at?: string
          whatsapp_accepted_at?: string | null
          whatsapp_accepted_ip?: string | null
        }
        Update: {
          application_id?: string
          client_supplier_id?: string | null
          company_id?: string
          contract_file_name?: string | null
          contract_file_url?: string | null
          contract_status?: string
          created_at?: string
          created_by?: string | null
          description?: string
          first_due_date?: string
          id?: string
          invoice_name?: string | null
          invoice_url?: string | null
          juros_mensal_pct?: number
          num_parcelas?: number
          parcela_amount?: number
          pdf_url?: string | null
          principal_amount?: number
          total_amount?: number
          updated_at?: string
          whatsapp_accepted_at?: string | null
          whatsapp_accepted_ip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_contracts_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "credit_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_decision_log: {
        Row: {
          application_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          decision: string | null
          id: string
          input: Json | null
          output: Json | null
          rules_snapshot: Json | null
          step: string
        }
        ComputedFields: never
        Insert: {
          application_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          decision?: string | null
          id?: string
          input?: Json | null
          output?: Json | null
          rules_snapshot?: Json | null
          step: string
        }
        Update: {
          application_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          decision?: string | null
          id?: string
          input?: Json | null
          output?: Json | null
          rules_snapshot?: Json | null
          step?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_decision_log_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "credit_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_ignored_occurrences: {
        Row: {
          application_id: string | null
          category: string
          company_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_notes: string | null
          descricao: string | null
          documento: string
          id: string
          occurrence_key: string
          raw_record: NonNullable<Json>
          request_reason: string | null
          requested_at: string
          requested_by: string | null
          scope: string
          status: string
          titulo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_id?: string | null
          category: string
          company_id: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          descricao?: string | null
          documento: string
          id?: string
          occurrence_key: string
          raw_record: NonNullable<Json>
          request_reason?: string | null
          requested_at?: string
          requested_by?: string | null
          scope?: string
          status?: string
          titulo?: string | null
          updated_at?: string
        }
        Update: {
          application_id?: string | null
          category?: string
          company_id?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          descricao?: string | null
          documento?: string
          id?: string
          occurrence_key?: string
          raw_record?: NonNullable<Json>
          request_reason?: string | null
          requested_at?: string
          requested_by?: string | null
          scope?: string
          status?: string
          titulo?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      credit_overridden_criteria: {
        Row: {
          actual_value: string | null
          application_id: string
          company_id: string
          created_at: string
          criterion: string
          criterion_label: string | null
          decided_at: string | null
          decided_by: string | null
          decision_notes: string | null
          id: string
          limit_value: string | null
          request_reason: string | null
          requested_at: string
          requested_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_value?: string | null
          application_id: string
          company_id: string
          created_at?: string
          criterion: string
          criterion_label?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          id?: string
          limit_value?: string | null
          request_reason?: string | null
          requested_at?: string
          requested_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          actual_value?: string | null
          application_id?: string
          company_id?: string
          created_at?: string
          criterion?: string
          criterion_label?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          id?: string
          limit_value?: string | null
          request_reason?: string | null
          requested_at?: string
          requested_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      credit_qualifications: {
        Row: {
          application_id: string
          cep: string | null
          cidade: string | null
          company_id: string
          created_at: string
          email: string | null
          endereco_entrega: string | null
          id: string
          notes: string | null
          profissao: string | null
          renda_mensal: number | null
          uf: string | null
          updated_at: string
          whatsapp_phone: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          cep?: string | null
          cidade?: string | null
          company_id: string
          created_at?: string
          email?: string | null
          endereco_entrega?: string | null
          id?: string
          notes?: string | null
          profissao?: string | null
          renda_mensal?: number | null
          uf?: string | null
          updated_at?: string
          whatsapp_phone: string
        }
        Update: {
          application_id?: string
          cep?: string | null
          cidade?: string | null
          company_id?: string
          created_at?: string
          email?: string | null
          endereco_entrega?: string | null
          id?: string
          notes?: string | null
          profissao?: string | null
          renda_mensal?: number | null
          uf?: string | null
          updated_at?: string
          whatsapp_phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_qualifications_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "credit_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_rules: {
        Row: {
          adverse_history_limit_factor: number
          adverse_history_term_factor: number
          analysis_stance: string
          bolsa_familia_block: boolean
          company_id: string
          consulta_price: number
          contract_clauses: string | null
          created_at: string
          ia_require_liveness: boolean
          ia_similarity_threshold: number
          id: string
          juros_mensal_pct: number
          letter_criteria_mode: NonNullable<Json>
          max_alertas_restricoes: number
          max_ccf_total: number
          max_classificacao_score: string
          max_contratos_recentes: string
          max_dependentes_bolsa_familia: number
          max_dias_inadimplencia_interna: number
          max_faturas_em_atraso: string
          max_pendencias_financeiras: number
          max_probabilidade_inadimplencia: number
          max_protestos: number
          min_idade_pf: number
          min_meses_cnpj: number
          min_nivel_confianca_levels: NonNullable<Json>
          min_score_analise: number
          mora_diaria_pct: number
          multa_atraso_pct: number
          parcela_minima: number
          score_analise_mode: string
          score_analise_scale_max: number
          score_bands: NonNullable<Json>
          score_weights: NonNullable<Json>
          stance_current_weight: number
          sugestao_negocio_block_buckets: NonNullable<Json>
          sugestao_negocio_block_levels: NonNullable<Json>
          teto_credito: number
          texto_pagamento_block_levels: NonNullable<Json>
          updated_at: string
          use_bureau_limits: boolean
        }
        ComputedFields: never
        Insert: {
          adverse_history_limit_factor?: number
          adverse_history_term_factor?: number
          analysis_stance?: string
          bolsa_familia_block?: boolean
          company_id: string
          consulta_price?: number
          contract_clauses?: string | null
          created_at?: string
          ia_require_liveness?: boolean
          ia_similarity_threshold?: number
          id?: string
          juros_mensal_pct?: number
          letter_criteria_mode?: NonNullable<Json>
          max_alertas_restricoes?: number
          max_ccf_total?: number
          max_classificacao_score?: string
          max_contratos_recentes?: string
          max_dependentes_bolsa_familia?: number
          max_dias_inadimplencia_interna?: number
          max_faturas_em_atraso?: string
          max_pendencias_financeiras?: number
          max_probabilidade_inadimplencia?: number
          max_protestos?: number
          min_idade_pf?: number
          min_meses_cnpj?: number
          min_nivel_confianca_levels?: NonNullable<Json>
          min_score_analise?: number
          mora_diaria_pct?: number
          multa_atraso_pct?: number
          parcela_minima?: number
          score_analise_mode?: string
          score_analise_scale_max?: number
          score_bands?: NonNullable<Json>
          score_weights?: NonNullable<Json>
          stance_current_weight?: number
          sugestao_negocio_block_buckets?: NonNullable<Json>
          sugestao_negocio_block_levels?: NonNullable<Json>
          teto_credito?: number
          texto_pagamento_block_levels?: NonNullable<Json>
          updated_at?: string
          use_bureau_limits?: boolean
        }
        Update: {
          adverse_history_limit_factor?: number
          adverse_history_term_factor?: number
          analysis_stance?: string
          bolsa_familia_block?: boolean
          company_id?: string
          consulta_price?: number
          contract_clauses?: string | null
          created_at?: string
          ia_require_liveness?: boolean
          ia_similarity_threshold?: number
          id?: string
          juros_mensal_pct?: number
          letter_criteria_mode?: NonNullable<Json>
          max_alertas_restricoes?: number
          max_ccf_total?: number
          max_classificacao_score?: string
          max_contratos_recentes?: string
          max_dependentes_bolsa_familia?: number
          max_dias_inadimplencia_interna?: number
          max_faturas_em_atraso?: string
          max_pendencias_financeiras?: number
          max_probabilidade_inadimplencia?: number
          max_protestos?: number
          min_idade_pf?: number
          min_meses_cnpj?: number
          min_nivel_confianca_levels?: NonNullable<Json>
          min_score_analise?: number
          mora_diaria_pct?: number
          multa_atraso_pct?: number
          parcela_minima?: number
          score_analise_mode?: string
          score_analise_scale_max?: number
          score_bands?: NonNullable<Json>
          score_weights?: NonNullable<Json>
          stance_current_weight?: number
          sugestao_negocio_block_buckets?: NonNullable<Json>
          sugestao_negocio_block_levels?: NonNullable<Json>
          teto_credito?: number
          texto_pagamento_block_levels?: NonNullable<Json>
          updated_at?: string
          use_bureau_limits?: boolean
        }
        Relationships: []
      }
      custom_roles: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      element_favorites: {
        Row: {
          created_at: string
          element_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          element_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          element_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "element_favorites_element_id_fkey"
            columns: ["element_id"]
            isOneToOne: false
            referencedRelation: "elements"
            referencedColumns: ["id"]
          },
        ]
      }
      element_work_groups: {
        Row: {
          added_by: string | null
          created_at: string | null
          element_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string | null
          element_id: string
          id?: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string | null
          element_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "element_work_groups_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "element_work_groups_element_id_fkey"
            columns: ["element_id"]
            isOneToOne: false
            referencedRelation: "elements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "element_work_groups_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      elements: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          position: number
          project_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          position?: number
          project_id: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          position?: number
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "elements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_categorization_memory: {
        Row: {
          category_id: string | null
          company_id: string
          created_at: string
          hits: number
          id: string
          pattern: string
          scope: string
          subcategory_id: string | null
          tag_ids: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          company_id: string
          created_at?: string
          hits?: number
          id?: string
          pattern: string
          scope?: string
          subcategory_id?: string | null
          tag_ids?: string[]
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          company_id?: string
          created_at?: string
          hits?: number
          id?: string
          pattern?: string
          scope?: string
          subcategory_id?: string | null
          tag_ids?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_categorization_memory_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "transaction_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_categorization_memory_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_categorization_memory_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "transaction_subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_tags: {
        Row: {
          color: string
          company_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          company_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          color?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_tags_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      financier_cedent_links: {
        Row: {
          active: boolean
          cedent_company_id: string
          created_at: string
          created_by: string | null
          financier_company_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cedent_company_id: string
          created_at?: string
          created_by?: string | null
          financier_company_id: string
          id?: string
        }
        Update: {
          active?: boolean
          cedent_company_id?: string
          created_at?: string
          created_by?: string | null
          financier_company_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financier_cedent_links_cedent_company_id_fkey"
            columns: ["cedent_company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financier_cedent_links_financier_company_id_fkey"
            columns: ["financier_company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      financier_contract_templates: {
        Row: {
          active: boolean
          body: string | null
          created_at: string
          created_by: string | null
          financier_company_id: string
          id: string
          kind: string
          name: string
          storage_path: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body?: string | null
          created_at?: string
          created_by?: string | null
          financier_company_id: string
          id?: string
          kind?: string
          name: string
          storage_path?: string | null
        }
        Update: {
          active?: boolean
          body?: string | null
          created_at?: string
          created_by?: string | null
          financier_company_id?: string
          id?: string
          kind?: string
          name?: string
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financier_contract_templates_financier_company_id_fkey"
            columns: ["financier_company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      financier_credit_rules: {
        Row: {
          active: boolean
          created_at: string
          financier_company_id: string
          id: string
          limit_per_cedent: number | null
          limit_per_debtor: number | null
          max_days: number
          max_installments: number
          max_title_amount: number | null
          min_days: number
          min_installments: number
          min_score: number | null
          min_title_amount: number
          monthly_discount_rate: number
          notes: string | null
          requires_invoice: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          financier_company_id: string
          id?: string
          limit_per_cedent?: number | null
          limit_per_debtor?: number | null
          max_days?: number
          max_installments?: number
          max_title_amount?: number | null
          min_days?: number
          min_installments?: number
          min_score?: number | null
          min_title_amount?: number
          monthly_discount_rate?: number
          notes?: string | null
          requires_invoice?: boolean
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          financier_company_id?: string
          id?: string
          limit_per_cedent?: number | null
          limit_per_debtor?: number | null
          max_days?: number
          max_installments?: number
          max_title_amount?: number | null
          min_days?: number
          min_installments?: number
          min_score?: number | null
          min_title_amount?: number
          monthly_discount_rate?: number
          notes?: string | null
          requires_invoice?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financier_credit_rules_financier_company_id_fkey"
            columns: ["financier_company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_access: {
        Row: {
          created_at: string
          element_id: string | null
          id: string
          invitation_id: string
          project_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          element_id?: string | null
          id?: string
          invitation_id: string
          project_id?: string | null
        }
        Update: {
          created_at?: string
          element_id?: string | null
          id?: string
          invitation_id?: string
          project_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitation_access_element_id_fkey"
            columns: ["element_id"]
            isOneToOne: false
            referencedRelation: "elements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_access_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_access_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_account_access: {
        Row: {
          account_id: string
          created_at: string
          id: string
          invitation_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          id?: string
          invitation_id: string
        }
        Update: {
          account_id?: string
          created_at?: string
          id?: string
          invitation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitation_account_access_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_account_access_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_account_group_access: {
        Row: {
          account_group_id: string
          created_at: string
          id: string
          invitation_id: string
        }
        ComputedFields: never
        Insert: {
          account_group_id: string
          created_at?: string
          id?: string
          invitation_id: string
        }
        Update: {
          account_group_id?: string
          created_at?: string
          id?: string
          invitation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitation_account_group_access_account_group_id_fkey"
            columns: ["account_group_id"]
            isOneToOne: false
            referencedRelation: "account_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_account_group_access_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_company_access: {
        Row: {
          company_id: string
          created_at: string
          id: string
          invitation_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          invitation_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          invitation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitation_company_access_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_company_access_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          access_all: boolean | null
          company_id: string
          company_limit: number | null
          created_at: string
          custom_role_id: string | null
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          is_used: boolean
          name: string | null
          role: Database["public"]["Enums"]["app_role"]
          temp_password: string
          token_hash: string | null
        }
        ComputedFields: never
        Insert: {
          access_all?: boolean | null
          company_id: string
          company_limit?: number | null
          created_at?: string
          custom_role_id?: string | null
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          is_used?: boolean
          name?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          temp_password: string
          token_hash?: string | null
        }
        Update: {
          access_all?: boolean | null
          company_id?: string
          company_limit?: number | null
          created_at?: string
          custom_role_id?: string | null
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          is_used?: boolean
          name?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          temp_password?: string
          token_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_custom_role_id_fkey"
            columns: ["custom_role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_auction_opportunities: {
        Row: {
          auction_date: string | null
          company_id: string
          created_at: string
          current_bid: number | null
          id: string
          location: string | null
          machine_id: string | null
          max_bid: number | null
          price_id: string | null
          reference_price: number | null
          setting_id: string | null
          status: string
          title: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          auction_date?: string | null
          company_id: string
          created_at?: string
          current_bid?: number | null
          id?: string
          location?: string | null
          machine_id?: string | null
          max_bid?: number | null
          price_id?: string | null
          reference_price?: number | null
          setting_id?: string | null
          status?: string
          title: string
          url?: string | null
        }
        Update: {
          auction_date?: string | null
          company_id?: string
          created_at?: string
          current_bid?: number | null
          id?: string
          location?: string | null
          machine_id?: string | null
          max_bid?: number | null
          price_id?: string | null
          reference_price?: number | null
          setting_id?: string | null
          status?: string
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "machine_auction_opportunities_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_auction_opportunities_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_auction_opportunities_price_id_fkey"
            columns: ["price_id"]
            isOneToOne: false
            referencedRelation: "machine_resale_prices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_auction_opportunities_setting_id_fkey"
            columns: ["setting_id"]
            isOneToOne: false
            referencedRelation: "machine_trade_settings"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_categories: {
        Row: {
          company_id: string
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "machine_categories_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_horimeter_logs: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          machine_id: string
          notes: string | null
          reading: number
          reference_id: string | null
          source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          machine_id: string
          notes?: string | null
          reading: number
          reference_id?: string | null
          source: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          machine_id?: string
          notes?: string | null
          reading?: number
          reference_id?: string | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "machine_horimeter_logs_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_locations: {
        Row: {
          company_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      machine_movements: {
        Row: {
          account_id: string | null
          buyer_client_id: string | null
          buyer_name: string | null
          company_id: string
          created_at: string
          created_by: string | null
          down_payment: number
          id: string
          installments_count: number | null
          machine_id: string
          movement_date: string
          movement_type: string
          notes: string | null
          payment_mode: string | null
          reason: string | null
          sale_amount: number
          transaction_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          buyer_client_id?: string | null
          buyer_name?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          down_payment?: number
          id?: string
          installments_count?: number | null
          machine_id: string
          movement_date?: string
          movement_type: string
          notes?: string | null
          payment_mode?: string | null
          reason?: string | null
          sale_amount?: number
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          buyer_client_id?: string | null
          buyer_name?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          down_payment?: number
          id?: string
          installments_count?: number | null
          machine_id?: string
          movement_date?: string
          movement_type?: string
          notes?: string | null
          payment_mode?: string | null
          reason?: string | null
          sale_amount?: number
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "machine_movements_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_movements_buyer_client_id_fkey"
            columns: ["buyer_client_id"]
            isOneToOne: false
            referencedRelation: "clients_suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_movements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_movements_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_movements_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_parts_purchases: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          description: string
          id: string
          machine_id: string
          payable_id: string | null
          purchase_date: string
          supplier: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id: string
          created_at?: string
          description: string
          id?: string
          machine_id: string
          payable_id?: string | null
          purchase_date?: string
          supplier?: string | null
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          description?: string
          id?: string
          machine_id?: string
          payable_id?: string | null
          purchase_date?: string
          supplier?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "machine_parts_purchases_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_parts_purchases_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_resale_prices: {
        Row: {
          brand: string | null
          company_id: string
          created_at: string
          id: string
          max_hours: number | null
          model: string
          reference_price: number
          researched_at: string | null
          setting_id: string | null
          sources: NonNullable<Json>
          suggested_price: number | null
          year_from: number | null
          year_to: number | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          company_id: string
          created_at?: string
          id?: string
          max_hours?: number | null
          model: string
          reference_price?: number
          researched_at?: string | null
          setting_id?: string | null
          sources?: NonNullable<Json>
          suggested_price?: number | null
          year_from?: number | null
          year_to?: number | null
        }
        Update: {
          brand?: string | null
          company_id?: string
          created_at?: string
          id?: string
          max_hours?: number | null
          model?: string
          reference_price?: number
          researched_at?: string | null
          setting_id?: string | null
          sources?: NonNullable<Json>
          suggested_price?: number | null
          year_from?: number | null
          year_to?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "machine_resale_prices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_resale_prices_setting_id_fkey"
            columns: ["setting_id"]
            isOneToOne: false
            referencedRelation: "machine_trade_settings"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_resales: {
        Row: {
          buyer_id: string | null
          company_id: string
          created_at: string
          id: string
          machine_id: string
          real_margin_pct: number | null
          receivable_id: string | null
          sale_date: string
          sale_price: number
          total_cost: number
        }
        ComputedFields: never
        Insert: {
          buyer_id?: string | null
          company_id: string
          created_at?: string
          id?: string
          machine_id: string
          real_margin_pct?: number | null
          receivable_id?: string | null
          sale_date?: string
          sale_price: number
          total_cost: number
        }
        Update: {
          buyer_id?: string | null
          company_id?: string
          created_at?: string
          id?: string
          machine_id?: string
          real_margin_pct?: number | null
          receivable_id?: string | null
          sale_date?: string
          sale_price?: number
          total_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "machine_resales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_resales_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_tag_links: {
        Row: {
          created_at: string
          machine_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          machine_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          machine_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "machine_tag_links_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_tag_links_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "machine_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_tags: {
        Row: {
          color: string
          company_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          company_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          color?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "machine_tags_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_trade_settings: {
        Row: {
          auction_sites: string | null
          category_id: string | null
          company_id: string
          created_at: string
          id: string
          keywords: string | null
          name: string
          profit_margin_pct: number
          recovery_pct: number
        }
        ComputedFields: never
        Insert: {
          auction_sites?: string | null
          category_id?: string | null
          company_id: string
          created_at?: string
          id?: string
          keywords?: string | null
          name: string
          profit_margin_pct?: number
          recovery_pct?: number
        }
        Update: {
          auction_sites?: string | null
          category_id?: string | null
          company_id?: string
          created_at?: string
          id?: string
          keywords?: string | null
          name?: string
          profit_margin_pct?: number
          recovery_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "machine_trade_settings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "machine_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_trade_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_types: {
        Row: {
          company_id: string
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      machines: {
        Row: {
          acquisition_date: string | null
          acquisition_source: string
          acquisition_value: number
          brand: string | null
          category: string
          company_id: string
          created_at: string
          created_by: string | null
          current_horimeter: number
          destination: string | null
          id: string
          location: string | null
          model: string | null
          name: string
          notes: string | null
          preventive_maintenance_interval_hours: number | null
          rental_price_daily: number | null
          rental_price_monthly: number | null
          rental_price_weekly: number | null
          sale_price: number | null
          serial_number: string | null
          status: string
          technical_status: string
          type_id: string | null
          updated_at: string
          usage_purpose: string[]
          year: number | null
        }
        ComputedFields: never
        Insert: {
          acquisition_date?: string | null
          acquisition_source?: string
          acquisition_value?: number
          brand?: string | null
          category?: string
          company_id: string
          created_at?: string
          created_by?: string | null
          current_horimeter?: number
          destination?: string | null
          id?: string
          location?: string | null
          model?: string | null
          name: string
          notes?: string | null
          preventive_maintenance_interval_hours?: number | null
          rental_price_daily?: number | null
          rental_price_monthly?: number | null
          rental_price_weekly?: number | null
          sale_price?: number | null
          serial_number?: string | null
          status?: string
          technical_status?: string
          type_id?: string | null
          updated_at?: string
          usage_purpose?: string[]
          year?: number | null
        }
        Update: {
          acquisition_date?: string | null
          acquisition_source?: string
          acquisition_value?: number
          brand?: string | null
          category?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          current_horimeter?: number
          destination?: string | null
          id?: string
          location?: string | null
          model?: string | null
          name?: string
          notes?: string | null
          preventive_maintenance_interval_hours?: number | null
          rental_price_daily?: number | null
          rental_price_monthly?: number | null
          rental_price_weekly?: number | null
          sale_price?: number | null
          serial_number?: string | null
          status?: string
          technical_status?: string
          type_id?: string | null
          updated_at?: string
          usage_purpose?: string[]
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "machines_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "machine_types"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_records: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string | null
          has_travel: boolean
          horimeter_at_service: number | null
          id: string
          machine_id: string
          mechanic_id: string | null
          paid_account_id: string | null
          payment_mode: string
          start_date: string
          status: string
          total_cost: number
          transaction_id: string | null
          travel_km: number | null
          travel_notes: string | null
          travel_vehicle_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          has_travel?: boolean
          horimeter_at_service?: number | null
          id?: string
          machine_id: string
          mechanic_id?: string | null
          paid_account_id?: string | null
          payment_mode?: string
          start_date: string
          status?: string
          total_cost?: number
          transaction_id?: string | null
          travel_km?: number | null
          travel_notes?: string | null
          travel_vehicle_id?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          has_travel?: boolean
          horimeter_at_service?: number | null
          id?: string
          machine_id?: string
          mechanic_id?: string | null
          paid_account_id?: string | null
          payment_mode?: string
          start_date?: string
          status?: string
          total_cost?: number
          transaction_id?: string | null
          travel_km?: number | null
          travel_notes?: string | null
          travel_vehicle_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_records_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_records_mechanic_id_fkey"
            columns: ["mechanic_id"]
            isOneToOne: false
            referencedRelation: "mechanics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_records_paid_account_id_fkey"
            columns: ["paid_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_records_travel_vehicle_id_fkey"
            columns: ["travel_vehicle_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
        ]
      }
      mechanics: {
        Row: {
          company_id: string
          created_at: string
          document: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          specialty: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          document?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          specialty?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          document?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          specialty?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      meetings: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          element_id: string
          id: string
          meeting_type: string
          scheduled_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          element_id: string
          id?: string
          meeting_type?: string
          scheduled_at: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          element_id?: string
          id?: string
          meeting_type?: string
          scheduled_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "meetings_element_id_fkey"
            columns: ["element_id"]
            isOneToOne: false
            referencedRelation: "elements"
            referencedColumns: ["id"]
          },
        ]
      }
      module_branding: {
        Row: {
          color: string | null
          display_name: string | null
          logo_url: string | null
          module_key: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          display_name?: string | null
          logo_url?: string | null
          module_key: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          color?: string | null
          display_name?: string | null
          logo_url?: string | null
          module_key?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      necta_classification_tags: {
        Row: {
          classification_id: string
          created_at: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          classification_id: string
          created_at?: string
          tag_id: string
        }
        Update: {
          classification_id?: string
          created_at?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_classification_tags_classification_id_fkey"
            columns: ["classification_id"]
            isOneToOne: false
            referencedRelation: "necta_classifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_classification_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "finance_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_classifications: {
        Row: {
          category_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          necta_ref_id: string
          necta_ref_type: string
          reconciled_at: string | null
          subcategory_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          necta_ref_id: string
          necta_ref_type?: string
          reconciled_at?: string | null
          subcategory_id?: string | null
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          necta_ref_id?: string
          necta_ref_type?: string
          reconciled_at?: string | null
          subcategory_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_classifications_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "transaction_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_classifications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_classifications_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "transaction_subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_company_credentials: {
        Row: {
          client_secret: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          secret_key: string
          token_name: string | null
          updated_at: string
          validated_at: string | null
        }
        ComputedFields: never
        Insert: {
          client_secret: string
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          secret_key: string
          token_name?: string | null
          updated_at?: string
          validated_at?: string | null
        }
        Update: {
          client_secret?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          secret_key?: string
          token_name?: string | null
          updated_at?: string
          validated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "necta_company_credentials_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_establishments: {
        Row: {
          address_city: string | null
          address_complement: string | null
          address_district: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          address_zip: string | null
          bank_account: string | null
          bank_account_document: string | null
          bank_account_holder: string | null
          bank_account_type: string | null
          bank_agency: string | null
          bank_code: string | null
          bank_name: string | null
          billet_config: Json | null
          birth_date: string | null
          charge_credentials_at: string | null
          closing_hours: string | null
          cnae_id: string | null
          company_id: string | null
          created_at: string
          created_by: string | null
          digital_account: boolean
          document: string | null
          documents: Json | null
          email: string | null
          establishment_format: string | null
          fee_plan_id: string | null
          fee_plan_name: string | null
          has_charge_credentials: boolean
          homologation_notes: string | null
          homologation_sent_at: string | null
          homologation_status: string
          id: string
          imported_from_necta: boolean
          instagram: string | null
          is_active: boolean
          is_own_profile: boolean
          legal_name: string | null
          legal_nature: string | null
          legal_nature_name: string | null
          marketplace_id: string | null
          mcc_id: string | null
          mcc_name: string | null
          necta_establishment_id: string | null
          necta_status: string | null
          notes: string | null
          opening_date: string | null
          opening_days: string[] | null
          opening_hours: string | null
          origin: string
          person_type: string
          phone: string | null
          pix_key: string | null
          pix_key_type: string | null
          raw: Json | null
          revenue: number | null
          term_accepted_at: string | null
          term_slug: string | null
          trade_name: string | null
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          address_city?: string | null
          address_complement?: string | null
          address_district?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          bank_account?: string | null
          bank_account_document?: string | null
          bank_account_holder?: string | null
          bank_account_type?: string | null
          bank_agency?: string | null
          bank_code?: string | null
          bank_name?: string | null
          billet_config?: Json | null
          birth_date?: string | null
          charge_credentials_at?: string | null
          closing_hours?: string | null
          cnae_id?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          digital_account?: boolean
          document?: string | null
          documents?: Json | null
          email?: string | null
          establishment_format?: string | null
          fee_plan_id?: string | null
          fee_plan_name?: string | null
          has_charge_credentials?: boolean
          homologation_notes?: string | null
          homologation_sent_at?: string | null
          homologation_status?: string
          id?: string
          imported_from_necta?: boolean
          instagram?: string | null
          is_active?: boolean
          is_own_profile?: boolean
          legal_name?: string | null
          legal_nature?: string | null
          legal_nature_name?: string | null
          marketplace_id?: string | null
          mcc_id?: string | null
          mcc_name?: string | null
          necta_establishment_id?: string | null
          necta_status?: string | null
          notes?: string | null
          opening_date?: string | null
          opening_days?: string[] | null
          opening_hours?: string | null
          origin?: string
          person_type?: string
          phone?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          raw?: Json | null
          revenue?: number | null
          term_accepted_at?: string | null
          term_slug?: string | null
          trade_name?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          address_city?: string | null
          address_complement?: string | null
          address_district?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          bank_account?: string | null
          bank_account_document?: string | null
          bank_account_holder?: string | null
          bank_account_type?: string | null
          bank_agency?: string | null
          bank_code?: string | null
          bank_name?: string | null
          billet_config?: Json | null
          birth_date?: string | null
          charge_credentials_at?: string | null
          closing_hours?: string | null
          cnae_id?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          digital_account?: boolean
          document?: string | null
          documents?: Json | null
          email?: string | null
          establishment_format?: string | null
          fee_plan_id?: string | null
          fee_plan_name?: string | null
          has_charge_credentials?: boolean
          homologation_notes?: string | null
          homologation_sent_at?: string | null
          homologation_status?: string
          id?: string
          imported_from_necta?: boolean
          instagram?: string | null
          is_active?: boolean
          is_own_profile?: boolean
          legal_name?: string | null
          legal_nature?: string | null
          legal_nature_name?: string | null
          marketplace_id?: string | null
          mcc_id?: string | null
          mcc_name?: string | null
          necta_establishment_id?: string | null
          necta_status?: string | null
          notes?: string | null
          opening_date?: string | null
          opening_days?: string[] | null
          opening_hours?: string | null
          origin?: string
          person_type?: string
          phone?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          raw?: Json | null
          revenue?: number | null
          term_accepted_at?: string | null
          term_slug?: string | null
          trade_name?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "necta_establishments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_fee_plans: {
        Row: {
          anticipation_fee: number | null
          bank_slip_fee: number | null
          company_id: string | null
          created_at: string
          created_by: string | null
          credit_fee: number | null
          credit_installment_fee: number | null
          debit_fee: number | null
          description: string | null
          id: string
          is_default: boolean
          name: string
          necta_plan_id: string | null
          pix_fee: number | null
          raw: Json | null
          royalty_percent: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anticipation_fee?: number | null
          bank_slip_fee?: number | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          credit_fee?: number | null
          credit_installment_fee?: number | null
          debit_fee?: number | null
          description?: string | null
          id?: string
          is_default?: boolean
          name: string
          necta_plan_id?: string | null
          pix_fee?: number | null
          raw?: Json | null
          royalty_percent?: number | null
          updated_at?: string
        }
        Update: {
          anticipation_fee?: number | null
          bank_slip_fee?: number | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          credit_fee?: number | null
          credit_installment_fee?: number | null
          debit_fee?: number | null
          description?: string | null
          id?: string
          is_default?: boolean
          name?: string
          necta_plan_id?: string | null
          pix_fee?: number | null
          raw?: Json | null
          royalty_percent?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_fee_plans_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_homologation_documents: {
        Row: {
          company_id: string
          document_type: string
          establishment_id: string
          file_name: string
          file_size: number
          id: string
          mime_type: string
          necta_response: Json | null
          rejection_reason: string | null
          request_id: string
          sent_at: string | null
          status: string
          storage_path: string
          uploaded_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          document_type: string
          establishment_id: string
          file_name: string
          file_size: number
          id?: string
          mime_type: string
          necta_response?: Json | null
          rejection_reason?: string | null
          request_id: string
          sent_at?: string | null
          status?: string
          storage_path: string
          uploaded_at?: string
        }
        Update: {
          company_id?: string
          document_type?: string
          establishment_id?: string
          file_name?: string
          file_size?: number
          id?: string
          mime_type?: string
          necta_response?: Json | null
          rejection_reason?: string | null
          request_id?: string
          sent_at?: string | null
          status?: string
          storage_path?: string
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_homologation_documents_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_homologation_documents_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "necta_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_homologation_documents_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "necta_homologation_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_homologation_requests: {
        Row: {
          client_completed_at: string | null
          company_id: string
          created_at: string
          created_by: string | null
          establishment_id: string
          expires_at: string
          id: string
          last_opened_at: string | null
          public_token_hash: string
          rejection_reason: string | null
          status: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_completed_at?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          establishment_id: string
          expires_at?: string
          id?: string
          last_opened_at?: string | null
          public_token_hash: string
          rejection_reason?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          client_completed_at?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          establishment_id?: string
          expires_at?: string
          id?: string
          last_opened_at?: string | null
          public_token_hash?: string
          rejection_reason?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_homologation_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_homologation_requests_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "necta_establishments"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_homologation_terms: {
        Row: {
          accepted_at: string
          company_id: string
          establishment_id: string
          id: string
          request_id: string
          term_slug: string
          term_version: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          company_id: string
          establishment_id: string
          id?: string
          request_id: string
          term_slug: string
          term_version?: string | null
        }
        Update: {
          accepted_at?: string
          company_id?: string
          establishment_id?: string
          id?: string
          request_id?: string
          term_slug?: string
          term_version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "necta_homologation_terms_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_homologation_terms_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "necta_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_homologation_terms_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "necta_homologation_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_ledger_entries: {
        Row: {
          account_id: string | null
          amount: number
          category_id: string | null
          category_source: string | null
          company_id: string
          counterparty: string | null
          created_at: string
          date: string
          description: string
          direction: string
          entry_type: string
          id: string
          necta_entry_id: string
          necta_sale_id: string | null
          raw: Json | null
          subcategory_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount?: number
          category_id?: string | null
          category_source?: string | null
          company_id: string
          counterparty?: string | null
          created_at?: string
          date: string
          description?: string
          direction?: string
          entry_type?: string
          id?: string
          necta_entry_id: string
          necta_sale_id?: string | null
          raw?: Json | null
          subcategory_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category_id?: string | null
          category_source?: string | null
          company_id?: string
          counterparty?: string | null
          created_at?: string
          date?: string
          description?: string
          direction?: string
          entry_type?: string
          id?: string
          necta_entry_id?: string
          necta_sale_id?: string | null
          raw?: Json | null
          subcategory_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_ledger_entries_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_ledger_entries_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "transaction_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_ledger_entries_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_ledger_entries_necta_sale_id_fkey"
            columns: ["necta_sale_id"]
            isOneToOne: false
            referencedRelation: "necta_sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_ledger_entries_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "transaction_subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_pos: {
        Row: {
          bound_at: string | null
          company_id: string | null
          created_at: string
          created_by: string | null
          establishment_id: string | null
          id: string
          model: string | null
          model_id: string | null
          necta_pos_id: string | null
          raw: Json | null
          serial_number: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bound_at?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          establishment_id?: string | null
          id?: string
          model?: string | null
          model_id?: string | null
          necta_pos_id?: string | null
          raw?: Json | null
          serial_number?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          bound_at?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          establishment_id?: string | null
          id?: string
          model?: string | null
          model_id?: string | null
          necta_pos_id?: string | null
          raw?: Json | null
          serial_number?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_pos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_pos_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "necta_establishments"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_sales: {
        Row: {
          account_id: string | null
          amount: number
          boleto_barcode: string | null
          boleto_digitable_line: string | null
          boleto_url: string | null
          category_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          establishment_id: string | null
          fee_amount: number | null
          id: string
          installments: number
          is_recurring: boolean
          last_sync_at: string | null
          method: string
          necta_buyer_id: string | null
          necta_payment_link_id: string | null
          necta_sale_id: string | null
          needs_review: boolean
          net_amount: number | null
          paid_at: string | null
          parent_sale_id: string | null
          payable_receivable_id: string | null
          payer_address_city: string | null
          payer_address_complement: string | null
          payer_address_neighborhood: string | null
          payer_address_number: string | null
          payer_address_postal_code: string | null
          payer_address_state: string | null
          payer_address_street: string | null
          payer_document: string | null
          payer_email: string | null
          payer_name: string | null
          payer_phone: string | null
          payment_url: string | null
          pix_copy_paste: string | null
          pix_qr_code: string | null
          provider_status: string | null
          raw: Json | null
          recurrence_count: number | null
          recurrence_index: number | null
          recurrence_interval: string | null
          refunded_at: string | null
          review_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          status_reference: string | null
          subcategory_id: string | null
          sync_error: string | null
          transaction_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount?: number
          boleto_barcode?: string | null
          boleto_digitable_line?: string | null
          boleto_url?: string | null
          category_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          establishment_id?: string | null
          fee_amount?: number | null
          id?: string
          installments?: number
          is_recurring?: boolean
          last_sync_at?: string | null
          method?: string
          necta_buyer_id?: string | null
          necta_payment_link_id?: string | null
          necta_sale_id?: string | null
          needs_review?: boolean
          net_amount?: number | null
          paid_at?: string | null
          parent_sale_id?: string | null
          payable_receivable_id?: string | null
          payer_address_city?: string | null
          payer_address_complement?: string | null
          payer_address_neighborhood?: string | null
          payer_address_number?: string | null
          payer_address_postal_code?: string | null
          payer_address_state?: string | null
          payer_address_street?: string | null
          payer_document?: string | null
          payer_email?: string | null
          payer_name?: string | null
          payer_phone?: string | null
          payment_url?: string | null
          pix_copy_paste?: string | null
          pix_qr_code?: string | null
          provider_status?: string | null
          raw?: Json | null
          recurrence_count?: number | null
          recurrence_index?: number | null
          recurrence_interval?: string | null
          refunded_at?: string | null
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          status_reference?: string | null
          subcategory_id?: string | null
          sync_error?: string | null
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          boleto_barcode?: string | null
          boleto_digitable_line?: string | null
          boleto_url?: string | null
          category_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          establishment_id?: string | null
          fee_amount?: number | null
          id?: string
          installments?: number
          is_recurring?: boolean
          last_sync_at?: string | null
          method?: string
          necta_buyer_id?: string | null
          necta_payment_link_id?: string | null
          necta_sale_id?: string | null
          needs_review?: boolean
          net_amount?: number | null
          paid_at?: string | null
          parent_sale_id?: string | null
          payable_receivable_id?: string | null
          payer_address_city?: string | null
          payer_address_complement?: string | null
          payer_address_neighborhood?: string | null
          payer_address_number?: string | null
          payer_address_postal_code?: string | null
          payer_address_state?: string | null
          payer_address_street?: string | null
          payer_document?: string | null
          payer_email?: string | null
          payer_name?: string | null
          payer_phone?: string | null
          payment_url?: string | null
          pix_copy_paste?: string | null
          pix_qr_code?: string | null
          provider_status?: string | null
          raw?: Json | null
          recurrence_count?: number | null
          recurrence_index?: number | null
          recurrence_interval?: string | null
          refunded_at?: string | null
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          status_reference?: string | null
          subcategory_id?: string | null
          sync_error?: string | null
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_sales_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_sales_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "transaction_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_sales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_sales_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "necta_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_sales_parent_sale_id_fkey"
            columns: ["parent_sale_id"]
            isOneToOne: false
            referencedRelation: "necta_sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_sales_payable_receivable_id_fkey"
            columns: ["payable_receivable_id"]
            isOneToOne: false
            referencedRelation: "payables_receivables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_sales_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "transaction_subcategories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_sales_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_seller_credentials: {
        Row: {
          client_secret: string
          company_id: string | null
          created_at: string
          establishment_id: string
          id: string
          necta_seller_id: string
          secret_key: string
          token_id: string | null
          token_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_secret: string
          company_id?: string | null
          created_at?: string
          establishment_id: string
          id?: string
          necta_seller_id: string
          secret_key: string
          token_id?: string | null
          token_name?: string | null
          updated_at?: string
        }
        Update: {
          client_secret?: string
          company_id?: string | null
          created_at?: string
          establishment_id?: string
          id?: string
          necta_seller_id?: string
          secret_key?: string
          token_id?: string | null
          token_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_seller_credentials_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: true
            referencedRelation: "necta_establishments"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_settlements: {
        Row: {
          company_id: string | null
          created_at: string
          establishment_id: string | null
          fee_amount: number | null
          gross_amount: number | null
          id: string
          merchant_document: string | null
          merchant_name: string | null
          necta_merchant_settlement_id: string | null
          necta_settlement_id: string | null
          net_amount: number | null
          orders_count: number | null
          raw: Json | null
          settlement_date: string | null
          status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          establishment_id?: string | null
          fee_amount?: number | null
          gross_amount?: number | null
          id?: string
          merchant_document?: string | null
          merchant_name?: string | null
          necta_merchant_settlement_id?: string | null
          necta_settlement_id?: string | null
          net_amount?: number | null
          orders_count?: number | null
          raw?: Json | null
          settlement_date?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          establishment_id?: string | null
          fee_amount?: number | null
          gross_amount?: number | null
          id?: string
          merchant_document?: string | null
          merchant_name?: string | null
          necta_merchant_settlement_id?: string | null
          necta_settlement_id?: string | null
          net_amount?: number | null
          orders_count?: number | null
          raw?: Json | null
          settlement_date?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_settlements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "necta_settlements_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "necta_establishments"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_webhook_endpoints: {
        Row: {
          company_id: string | null
          created_at: string
          created_by: string | null
          events: string[]
          id: string
          is_active: boolean
          necta_endpoint_id: string | null
          raw: Json | null
          scope: string
          scope_uuid: string | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          events?: string[]
          id?: string
          is_active?: boolean
          necta_endpoint_id?: string | null
          raw?: Json | null
          scope?: string
          scope_uuid?: string | null
          updated_at?: string
          url: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          events?: string[]
          id?: string
          is_active?: boolean
          necta_endpoint_id?: string | null
          raw?: Json | null
          scope?: string
          scope_uuid?: string | null
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_webhook_endpoints_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      necta_webhook_events: {
        Row: {
          company_id: string | null
          event_type: string | null
          id: string
          necta_reference_id: string | null
          payload: NonNullable<Json>
          process_error: string | null
          processed: boolean
          received_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          event_type?: string | null
          id?: string
          necta_reference_id?: string | null
          payload?: NonNullable<Json>
          process_error?: string | null
          processed?: boolean
          received_at?: string
        }
        Update: {
          company_id?: string | null
          event_type?: string | null
          id?: string
          necta_reference_id?: string | null
          payload?: NonNullable<Json>
          process_error?: string | null
          processed?: boolean
          received_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "necta_webhook_events_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          reference_id: string | null
          reference_type: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          reference_id?: string | null
          reference_type?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          reference_id?: string | null
          reference_type?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      operators: {
        Row: {
          company_id: string
          created_at: string
          document: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          document?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          document?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      payable_receivable_tags: {
        Row: {
          created_at: string
          payable_receivable_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          payable_receivable_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          payable_receivable_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payable_receivable_tags_payable_receivable_id_fkey"
            columns: ["payable_receivable_id"]
            isOneToOne: false
            referencedRelation: "payables_receivables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payable_receivable_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "finance_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      payables_receivables: {
        Row: {
          amount: number | null
          assignment_id: string | null
          category_id: string | null
          client_supplier_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          credit_contract_id: string | null
          description: string
          due_date: string
          id: string
          installment_number: number | null
          is_amount_pending: boolean
          machine_movement_id: string | null
          maintenance_id: string | null
          paid_account_id: string | null
          paid_amount: number | null
          paid_by: string | null
          paid_date: string | null
          parent_id: string | null
          payment_type: string
          rental_id: string | null
          status: string
          subcategory_id: string | null
          total_installments: number | null
          transaction_id: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          assignment_id?: string | null
          category_id?: string | null
          client_supplier_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          credit_contract_id?: string | null
          description: string
          due_date: string
          id?: string
          installment_number?: number | null
          is_amount_pending?: boolean
          machine_movement_id?: string | null
          maintenance_id?: string | null
          paid_account_id?: string | null
          paid_amount?: number | null
          paid_by?: string | null
          paid_date?: string | null
          parent_id?: string | null
          payment_type: string
          rental_id?: string | null
          status?: string
          subcategory_id?: string | null
          total_installments?: number | null
          transaction_id?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          amount?: number | null
          assignment_id?: string | null
          category_id?: string | null
          client_supplier_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          credit_contract_id?: string | null
          description?: string
          due_date?: string
          id?: string
          installment_number?: number | null
          is_amount_pending?: boolean
          machine_movement_id?: string | null
          maintenance_id?: string | null
          paid_account_id?: string | null
          paid_amount?: number | null
          paid_by?: string | null
          paid_date?: string | null
          parent_id?: string | null
          payment_type?: string
          rental_id?: string | null
          status?: string
          subcategory_id?: string | null
          total_installments?: number | null
          transaction_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payables_receivables_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "transaction_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payables_receivables_client_supplier_id_fkey"
            columns: ["client_supplier_id"]
            isOneToOne: false
            referencedRelation: "clients_suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payables_receivables_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payables_receivables_machine_movement_id_fkey"
            columns: ["machine_movement_id"]
            isOneToOne: false
            referencedRelation: "machine_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payables_receivables_paid_account_id_fkey"
            columns: ["paid_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payables_receivables_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "payables_receivables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payables_receivables_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "transaction_subcategories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payables_receivables_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      pix_charge_splits: {
        Row: {
          calculated_amount: number
          company_id: string
          created_at: string
          created_by: string | null
          executed_at: string | null
          id: string
          manual: boolean
          payable_receivable_id: string
          psp_reference: string | null
          recipient_id: string
          rule_id: string | null
          status: Database["public"]["Enums"]["split_status"]
          updated_at: string
          value: number
          value_type: Database["public"]["Enums"]["split_value_type"]
        }
        ComputedFields: never
        Insert: {
          calculated_amount: number
          company_id: string
          created_at?: string
          created_by?: string | null
          executed_at?: string | null
          id?: string
          manual?: boolean
          payable_receivable_id: string
          psp_reference?: string | null
          recipient_id: string
          rule_id?: string | null
          status?: Database["public"]["Enums"]["split_status"]
          updated_at?: string
          value: number
          value_type: Database["public"]["Enums"]["split_value_type"]
        }
        Update: {
          calculated_amount?: number
          company_id?: string
          created_at?: string
          created_by?: string | null
          executed_at?: string | null
          id?: string
          manual?: boolean
          payable_receivable_id?: string
          psp_reference?: string | null
          recipient_id?: string
          rule_id?: string | null
          status?: Database["public"]["Enums"]["split_status"]
          updated_at?: string
          value?: number
          value_type?: Database["public"]["Enums"]["split_value_type"]
        }
        Relationships: [
          {
            foreignKeyName: "pix_charge_splits_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_charge_splits_payable_receivable_id_fkey"
            columns: ["payable_receivable_id"]
            isOneToOne: false
            referencedRelation: "payables_receivables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_charge_splits_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "split_recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_charge_splits_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "split_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          updated_at: string
          user_id: string
          whatsapp_phone: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
          whatsapp_phone?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
          whatsapp_phone?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          color: string
          company_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          company_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          color?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          created_at: string | null
          id: string
          subscription: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          subscription: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          subscription?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      receivable_assignment_attachments: {
        Row: {
          assignment_id: string | null
          company_id: string
          created_at: string
          file_name: string
          id: string
          kind: string
          payable_receivable_id: string
          storage_path: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          assignment_id?: string | null
          company_id: string
          created_at?: string
          file_name: string
          id?: string
          kind?: string
          payable_receivable_id: string
          storage_path: string
          uploaded_by?: string | null
        }
        Update: {
          assignment_id?: string | null
          company_id?: string
          created_at?: string
          file_name?: string
          id?: string
          kind?: string
          payable_receivable_id?: string
          storage_path?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "receivable_assignment_attachments_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "receivable_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivable_assignment_attachments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivable_assignment_attachments_payable_receivable_id_fkey"
            columns: ["payable_receivable_id"]
            isOneToOne: false
            referencedRelation: "payables_receivables"
            referencedColumns: ["id"]
          },
        ]
      }
      receivable_assignment_events: {
        Row: {
          assignment_id: string
          created_at: string
          created_by: string | null
          event_type: string
          id: string
          payload: Json | null
          request_id: string | null
          response: Json | null
          success: boolean | null
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          created_at?: string
          created_by?: string | null
          event_type: string
          id?: string
          payload?: Json | null
          request_id?: string | null
          response?: Json | null
          success?: boolean | null
        }
        Update: {
          assignment_id?: string
          created_at?: string
          created_by?: string | null
          event_type?: string
          id?: string
          payload?: Json | null
          request_id?: string | null
          response?: Json | null
          success?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "receivable_assignment_events_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "receivable_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      receivable_assignments: {
        Row: {
          cedent_company_id: string
          cedent_name: string | null
          created_at: string
          debtor_name: string | null
          decided_at: string | null
          decided_by: string | null
          disbursed_at: string | null
          disbursement_method: string | null
          disbursement_note: string | null
          disbursement_proof_path: string | null
          disbursement_sale_id: string | null
          disbursement_transfer_id: string | null
          discount_amount: number
          discount_rate: number
          due_date: string | null
          face_amount: number
          financier_company_id: string
          id: string
          necta_sale_id: string | null
          net_amount: number
          payable_receivable_id: string
          rejection_reason: string | null
          requested_by: string | null
          settled_at: string | null
          status: string
          title_description: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cedent_company_id: string
          cedent_name?: string | null
          created_at?: string
          debtor_name?: string | null
          decided_at?: string | null
          decided_by?: string | null
          disbursed_at?: string | null
          disbursement_method?: string | null
          disbursement_note?: string | null
          disbursement_proof_path?: string | null
          disbursement_sale_id?: string | null
          disbursement_transfer_id?: string | null
          discount_amount?: number
          discount_rate?: number
          due_date?: string | null
          face_amount: number
          financier_company_id: string
          id?: string
          necta_sale_id?: string | null
          net_amount: number
          payable_receivable_id: string
          rejection_reason?: string | null
          requested_by?: string | null
          settled_at?: string | null
          status?: string
          title_description?: string | null
          updated_at?: string
        }
        Update: {
          cedent_company_id?: string
          cedent_name?: string | null
          created_at?: string
          debtor_name?: string | null
          decided_at?: string | null
          decided_by?: string | null
          disbursed_at?: string | null
          disbursement_method?: string | null
          disbursement_note?: string | null
          disbursement_proof_path?: string | null
          disbursement_sale_id?: string | null
          disbursement_transfer_id?: string | null
          discount_amount?: number
          discount_rate?: number
          due_date?: string | null
          face_amount?: number
          financier_company_id?: string
          id?: string
          necta_sale_id?: string | null
          net_amount?: number
          payable_receivable_id?: string
          rejection_reason?: string | null
          requested_by?: string | null
          settled_at?: string | null
          status?: string
          title_description?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "receivable_assignments_cedent_company_id_fkey"
            columns: ["cedent_company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivable_assignments_disbursement_sale_id_fkey"
            columns: ["disbursement_sale_id"]
            isOneToOne: false
            referencedRelation: "necta_sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivable_assignments_disbursement_transfer_id_fkey"
            columns: ["disbursement_transfer_id"]
            isOneToOne: false
            referencedRelation: "seller_transfers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivable_assignments_financier_company_id_fkey"
            columns: ["financier_company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivable_assignments_payable_receivable_id_fkey"
            columns: ["payable_receivable_id"]
            isOneToOne: false
            referencedRelation: "payables_receivables"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_kit_items: {
        Row: {
          created_at: string
          id: string
          kit_id: string
          machine_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kit_id: string
          machine_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kit_id?: string
          machine_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_kit_items_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "rental_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_kit_items_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_kits: {
        Row: {
          company_id: string
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      rental_machines: {
        Row: {
          created_at: string
          id: string
          machine_id: string
          price_snapshot: number | null
          rental_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          machine_id: string
          price_snapshot?: number | null
          rental_id: string
        }
        Update: {
          created_at?: string
          id?: string
          machine_id?: string
          price_snapshot?: number | null
          rental_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_machines_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_machines_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_price_tables: {
        Row: {
          company_id: string
          created_at: string
          id: string
          machine_id: string
          max_qty: number | null
          min_qty: number
          price: number
          unit: string
          updated_at: string
          valid_from: string | null
          valid_to: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          machine_id: string
          max_qty?: number | null
          min_qty?: number
          price: number
          unit: string
          updated_at?: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          machine_id?: string
          max_qty?: number | null
          min_qty?: number
          price?: number
          unit?: string
          updated_at?: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rental_price_tables_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
        ]
      }
      rentals: {
        Row: {
          billing_frequency: string | null
          client_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          end_date: string | null
          horimeter_end: number | null
          horimeter_start: number | null
          id: string
          installments_count: number | null
          kit_id: string | null
          notes: string | null
          operator_id: string | null
          paid_account_id: string | null
          payment_mode: string
          qty: number
          start_date: string
          status: string
          total_amount: number
          transaction_id: string | null
          unit: string
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_frequency?: string | null
          client_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          horimeter_end?: number | null
          horimeter_start?: number | null
          id?: string
          installments_count?: number | null
          kit_id?: string | null
          notes?: string | null
          operator_id?: string | null
          paid_account_id?: string | null
          payment_mode?: string
          qty?: number
          start_date: string
          status?: string
          total_amount?: number
          transaction_id?: string | null
          unit: string
          unit_price?: number
          updated_at?: string
        }
        Update: {
          billing_frequency?: string | null
          client_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          horimeter_end?: number | null
          horimeter_start?: number | null
          id?: string
          installments_count?: number | null
          kit_id?: string | null
          notes?: string | null
          operator_id?: string | null
          paid_account_id?: string | null
          payment_mode?: string
          qty?: number
          start_date?: string
          status?: string
          total_amount?: number
          transaction_id?: string | null
          unit?: string
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentals_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "rental_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentals_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "operators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentals_paid_account_id_fkey"
            columns: ["paid_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          allowed: boolean
          created_at: string
          id: string
          permission_key: string
          role_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allowed?: boolean
          created_at?: string
          id?: string
          permission_key: string
          role_key: string
          updated_at?: string
        }
        Update: {
          allowed?: boolean
          created_at?: string
          id?: string
          permission_key?: string
          role_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      seller_transfers: {
        Row: {
          amount: number
          assignment_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          error: string | null
          from_company_id: string
          id: string
          kind: string
          request_id: string
          response: Json | null
          status: string
          to_company_id: string | null
          to_seller_id: string | null
          to_seller_name: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          assignment_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          error?: string | null
          from_company_id: string
          id?: string
          kind?: string
          request_id: string
          response?: Json | null
          status?: string
          to_company_id?: string | null
          to_seller_id?: string | null
          to_seller_name?: string | null
        }
        Update: {
          amount?: number
          assignment_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          error?: string | null
          from_company_id?: string
          id?: string
          kind?: string
          request_id?: string
          response?: Json | null
          status?: string
          to_company_id?: string | null
          to_seller_id?: string | null
          to_seller_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seller_transfers_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "receivable_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_transfers_from_company_id_fkey"
            columns: ["from_company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_transfers_to_company_id_fkey"
            columns: ["to_company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      split_recipients: {
        Row: {
          active: boolean
          bank_account: string | null
          bank_branch: string | null
          bank_name: string | null
          company_id: string
          created_at: string
          created_by: string | null
          document: string | null
          id: string
          name: string
          notes: string | null
          pix_key: string
          pix_key_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bank_account?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          document?: string | null
          id?: string
          name: string
          notes?: string | null
          pix_key: string
          pix_key_type: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          bank_account?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          document?: string | null
          id?: string
          name?: string
          notes?: string | null
          pix_key?: string
          pix_key_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "split_recipients_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      split_rules: {
        Row: {
          active: boolean
          client_supplier_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          priority: number
          recipient_id: string
          scope: Database["public"]["Enums"]["split_scope"]
          scope_ref_id: string | null
          updated_at: string
          value: number
          value_type: Database["public"]["Enums"]["split_value_type"]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          client_supplier_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          priority?: number
          recipient_id: string
          scope?: Database["public"]["Enums"]["split_scope"]
          scope_ref_id?: string | null
          updated_at?: string
          value: number
          value_type?: Database["public"]["Enums"]["split_value_type"]
        }
        Update: {
          active?: boolean
          client_supplier_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          priority?: number
          recipient_id?: string
          scope?: Database["public"]["Enums"]["split_scope"]
          scope_ref_id?: string | null
          updated_at?: string
          value?: number
          value_type?: Database["public"]["Enums"]["split_value_type"]
        }
        Relationships: [
          {
            foreignKeyName: "split_rules_client_supplier_id_fkey"
            columns: ["client_supplier_id"]
            isOneToOne: false
            referencedRelation: "clients_suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "split_rules_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "split_rules_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "split_recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      statement_imports: {
        Row: {
          account_id: string | null
          bank_name: string | null
          closing_balance: number | null
          company_id: string
          computed_closing_balance: number | null
          created_at: string
          created_by: string | null
          file_format: string
          file_name: string
          id: string
          notes: string | null
          opening_balance: number | null
          period_end: string | null
          period_start: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          bank_name?: string | null
          closing_balance?: number | null
          company_id: string
          computed_closing_balance?: number | null
          created_at?: string
          created_by?: string | null
          file_format?: string
          file_name: string
          id?: string
          notes?: string | null
          opening_balance?: number | null
          period_end?: string | null
          period_start?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          bank_name?: string | null
          closing_balance?: number | null
          company_id?: string
          computed_closing_balance?: number | null
          created_at?: string
          created_by?: string | null
          file_format?: string
          file_name?: string
          id?: string
          notes?: string | null
          opening_balance?: number | null
          period_end?: string | null
          period_start?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "statement_imports_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_imports_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      statement_lines: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          date: string
          duplicate_of_transaction_id: string | null
          duplicate_reason: string | null
          external_id: string | null
          fingerprint: string | null
          id: string
          import_id: string
          line_index: number
          payable_receivable_id: string | null
          raw_description: string
          receipt_details: string | null
          receipt_name: string | null
          receipt_path: string | null
          reconciled_at: string | null
          reconciled_by: string | null
          running_balance: number | null
          status: string
          suggested_account_id: string | null
          suggested_category_id: string | null
          suggested_description: string | null
          suggested_subcategory_id: string | null
          suggestion_confidence: number | null
          suggestion_source: string | null
          tag_ids: string[]
          transaction_id: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          date: string
          duplicate_of_transaction_id?: string | null
          duplicate_reason?: string | null
          external_id?: string | null
          fingerprint?: string | null
          id?: string
          import_id: string
          line_index?: number
          payable_receivable_id?: string | null
          raw_description: string
          receipt_details?: string | null
          receipt_name?: string | null
          receipt_path?: string | null
          reconciled_at?: string | null
          reconciled_by?: string | null
          running_balance?: number | null
          status?: string
          suggested_account_id?: string | null
          suggested_category_id?: string | null
          suggested_description?: string | null
          suggested_subcategory_id?: string | null
          suggestion_confidence?: number | null
          suggestion_source?: string | null
          tag_ids?: string[]
          transaction_id?: string | null
          type?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          date?: string
          duplicate_of_transaction_id?: string | null
          duplicate_reason?: string | null
          external_id?: string | null
          fingerprint?: string | null
          id?: string
          import_id?: string
          line_index?: number
          payable_receivable_id?: string | null
          raw_description?: string
          receipt_details?: string | null
          receipt_name?: string | null
          receipt_path?: string | null
          reconciled_at?: string | null
          reconciled_by?: string | null
          running_balance?: number | null
          status?: string
          suggested_account_id?: string | null
          suggested_category_id?: string | null
          suggested_description?: string | null
          suggested_subcategory_id?: string | null
          suggestion_confidence?: number | null
          suggestion_source?: string | null
          tag_ids?: string[]
          transaction_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "statement_lines_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_lines_duplicate_of_transaction_id_fkey"
            columns: ["duplicate_of_transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_lines_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "statement_imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_lines_payable_receivable_id_fkey"
            columns: ["payable_receivable_id"]
            isOneToOne: false
            referencedRelation: "payables_receivables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_lines_suggested_account_id_fkey"
            columns: ["suggested_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_lines_suggested_category_id_fkey"
            columns: ["suggested_category_id"]
            isOneToOne: false
            referencedRelation: "transaction_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_lines_suggested_subcategory_id_fkey"
            columns: ["suggested_subcategory_id"]
            isOneToOne: false
            referencedRelation: "transaction_subcategories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_lines_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      status_configs: {
        Row: {
          color: string
          company_id: string
          created_at: string
          id: string
          name: string
          priority: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          company_id: string
          created_at?: string
          id?: string
          name: string
          priority?: number
          updated_at?: string
        }
        Update: {
          color?: string
          company_id?: string
          created_at?: string
          id?: string
          name?: string
          priority?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "status_configs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      task_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_type: string | null
          file_url: string
          id: string
          task_id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_type?: string | null
          file_url: string
          id?: string
          task_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          file_type?: string | null
          file_url?: string
          id?: string
          task_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_attachments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          task_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          description: string | null
          element_id: string
          end_date: string | null
          estimated_value: number | null
          id: string
          is_hidden: boolean
          name: string
          observation: string | null
          parent_task_id: string | null
          position: number
          priority: number | null
          responsible_id: string | null
          start_date: string | null
          status_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          element_id: string
          end_date?: string | null
          estimated_value?: number | null
          id?: string
          is_hidden?: boolean
          name: string
          observation?: string | null
          parent_task_id?: string | null
          position?: number
          priority?: number | null
          responsible_id?: string | null
          start_date?: string | null
          status_id?: string | null
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          element_id?: string
          end_date?: string | null
          estimated_value?: number | null
          id?: string
          is_hidden?: boolean
          name?: string
          observation?: string | null
          parent_task_id?: string | null
          position?: number
          priority?: number | null
          responsible_id?: string | null
          start_date?: string | null
          status_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_element_id_fkey"
            columns: ["element_id"]
            isOneToOne: false
            referencedRelation: "elements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_status_id_fkey"
            columns: ["status_id"]
            isOneToOne: false
            referencedRelation: "status_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_categories: {
        Row: {
          color: string
          company_id: string
          created_at: string
          id: string
          monthly_budget: number | null
          name: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          company_id: string
          created_at?: string
          id?: string
          monthly_budget?: number | null
          name: string
          type: string
          updated_at?: string
        }
        Update: {
          color?: string
          company_id?: string
          created_at?: string
          id?: string
          monthly_budget?: number | null
          name?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transaction_categories_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_subcategories: {
        Row: {
          category_id: string
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transaction_subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "transaction_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_tags: {
        Row: {
          created_at: string
          tag_id: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          tag_id: string
          transaction_id: string
        }
        Update: {
          created_at?: string
          tag_id?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transaction_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "finance_tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_tags_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string
          amount: number
          category_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          date: string
          description: string
          id: string
          notes: string | null
          subcategory_id: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount: number
          category_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          date?: string
          description: string
          id?: string
          notes?: string | null
          subcategory_id?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          amount?: number
          category_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          date?: string
          description?: string
          id?: string
          notes?: string | null
          subcategory_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "transaction_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "transaction_subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      transfer_tags: {
        Row: {
          created_at: string
          tag_id: string
          transfer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          tag_id: string
          transfer_id: string
        }
        Update: {
          created_at?: string
          tag_id?: string
          transfer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfer_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "finance_tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_tags_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      transfers: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          created_by: string | null
          date: string
          description: string | null
          from_account_id: string
          id: string
          to_account_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          created_by?: string | null
          date?: string
          description?: string | null
          from_account_id: string
          id?: string
          to_account_id: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          created_by?: string | null
          date?: string
          description?: string | null
          from_account_id?: string
          id?: string
          to_account_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfers_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfers_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_account_access: {
        Row: {
          account_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          account_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_account_access_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_account_group_access: {
        Row: {
          account_group_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_group_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          account_group_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_account_group_access_account_group_id_fkey"
            columns: ["account_group_id"]
            isOneToOne: false
            referencedRelation: "account_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      user_companies: {
        Row: {
          company_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_companies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_element_access: {
        Row: {
          created_at: string
          element_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          element_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          element_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_element_access_element_id_fkey"
            columns: ["element_id"]
            isOneToOne: false
            referencedRelation: "elements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_project_access: {
        Row: {
          created_at: string
          id: string
          project_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          project_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_project_access_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          company_limit: number | null
          custom_role_id: string | null
          id: string
          invitation_limit: number | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_limit?: number | null
          custom_role_id?: string | null
          id?: string
          invitation_limit?: number | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          company_limit?: number | null
          custom_role_id?: string | null
          id?: string
          invitation_limit?: number | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_custom_role_id_fkey"
            columns: ["custom_role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_message_logs: {
        Row: {
          amount: number | null
          company_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          error_message: string | null
          id: string
          kind: string
          method: string | null
          provider_message_id: string | null
          recipient_name: string | null
          recipient_phone: string
          response: Json | null
          success: boolean
          template_name: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          error_message?: string | null
          id?: string
          kind: string
          method?: string | null
          provider_message_id?: string | null
          recipient_name?: string | null
          recipient_phone: string
          response?: Json | null
          success?: boolean
          template_name?: string | null
        }
        Update: {
          amount?: number | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          error_message?: string | null
          id?: string
          kind?: string
          method?: string | null
          provider_message_id?: string | null
          recipient_name?: string | null
          recipient_phone?: string
          response?: Json | null
          success?: boolean
          template_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_message_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: {
        Args: { _invitation_id: string; _user_id: string }
        Returns: boolean
      }
      check_invitation_status: {
        Args: { _invitation_id: string }
        Returns: {
          invitation_exists: boolean
          invitation_name: string
          is_expired: boolean
          is_used: boolean
          user_email: string
          user_exists: boolean
        }[]
      }
      count_companies_created_by: {
        Args: { _user_id: string }
        Returns: number
      }
      ensure_necta_mirror_account: {
        Args: { _company_id: string }
        Returns: string
      }
      generate_invitation_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_company_limit: { Args: { _user_id: string }; Returns: number }
      get_invitation_by_id: {
        Args: { _invitation_id: string }
        Returns: {
          company_id: string
          email: string
          expires_at: string
          id: string
          is_used: boolean
          name: string
          role: Database["public"]["Enums"]["app_role"]
          temp_password: string
        }[]
      }
      get_user_company_ids: { Args: { _user_id: string }; Returns: string[] }
      get_user_permissions: {
        Args: { _user_id: string }
        Returns: {
          allowed: boolean
          permission_key: string
        }[]
      }
      has_company_access: {
        Args: { _company_id: string; _user_id: string }
        Returns: boolean
      }
      has_permission: {
        Args: { _permission_key: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hash_invitation_token: { Args: { token: string }; Returns: string }
      is_supervisor: { Args: { _user_id: string }; Returns: boolean }
      validate_invitation_token: {
        Args: { _invitation_id: string; _token: string }
        Returns: {
          company_id: string
          email: string
          expires_at: string
          id: string
          is_used: boolean
          is_valid: boolean
          name: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
    }
    Enums: {
      app_role: "supervisor" | "gerente" | "operador"
      split_scope: "global" | "category" | "client_supplier" | "tag"
      split_status: "pending" | "executed" | "failed"
      split_value_type: "percent" | "fixed"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["supervisor", "gerente", "operador"],
      split_scope: ["global", "category", "client_supplier", "tag"],
      split_status: ["pending", "executed", "failed"],
      split_value_type: ["percent", "fixed"],
    },
  },
} as const
