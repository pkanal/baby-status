
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "baby": {
                  Row: {
                    "born_at": string | null,"born_on": string | null,"id": number,"lat": number | null,"lng": number | null,"moon_sign": string | null,"name": string | null,"photo_alt": string | null,"photo_path": string | null,"place_name": string | null,"rising_sign": string | null,"sun_sign": string | null,"time_zone": string | null,"updated_at": string,"weight_oz": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "born_at"?: string | null,"born_on"?: string | null,"id"?: number,"lat"?: number | null,"lng"?: number | null,"moon_sign"?: string | null,"name"?: string | null,"photo_alt"?: string | null,"photo_path"?: string | null,"place_name"?: string | null,"rising_sign"?: string | null,"sun_sign"?: string | null,"time_zone"?: string | null,"updated_at"?: string,"weight_oz"?: number | null
                  }
                  Update: {
                    "born_at"?: string | null,"born_on"?: string | null,"id"?: number,"lat"?: number | null,"lng"?: number | null,"moon_sign"?: string | null,"name"?: string | null,"photo_alt"?: string | null,"photo_path"?: string | null,"place_name"?: string | null,"rising_sign"?: string | null,"sun_sign"?: string | null,"time_zone"?: string | null,"updated_at"?: string,"weight_oz"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "baby_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "page"
      referencedColumns: ["id"]
    }
                  ]
                },"notes": {
                  Row: {
                    "body": string,"created_at": string,"hidden_at": string | null,"hidden_by": string | null,"id": number,"kind": string,"person_id": string,"pushed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"hidden_at"?: string | null,"hidden_by"?: string | null,"id"?: never,"kind"?: string,"person_id": string,"pushed_at"?: string | null
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"hidden_at"?: string | null,"hidden_by"?: string | null,"id"?: never,"kind"?: string,"person_id"?: string,"pushed_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notes_hidden_by_fkey"
      columns: ["hidden_by"]
isOneToOne: false
      referencedRelation: "people"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notes_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "people"
      referencedColumns: ["id"]
    }
                  ]
                },"page": {
                  Row: {
                    "closed_at": string | null,"due_date": string | null,"id": number,"join_secret": string | null,"link_made_at": string | null,"name": string | null,"notes_changed_at": string,"setup_done_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"due_date"?: string | null,"id": number,"join_secret"?: string | null,"link_made_at"?: string | null,"name"?: string | null,"notes_changed_at"?: string,"setup_done_at"?: string | null
                  }
                  Update: {
                    "closed_at"?: string | null,"due_date"?: string | null,"id"?: number,"join_secret"?: string | null,"link_made_at"?: string | null,"name"?: string | null,"notes_changed_at"?: string,"setup_done_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"people": {
                  Row: {
                    "added_by": string | null,"email": string,"id": string,"join_pushed_at": string | null,"joined_at": string | null,"name": string | null,"people_seen_at": string | null,"removed_at": string | null,"role": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "added_by"?: string | null,"email": string,"id"?: string,"join_pushed_at"?: string | null,"joined_at"?: string | null,"name"?: string | null,"people_seen_at"?: string | null,"removed_at"?: string | null,"role": string,"user_id"?: string | null
                  }
                  Update: {
                    "added_by"?: string | null,"email"?: string,"id"?: string,"join_pushed_at"?: string | null,"joined_at"?: string | null,"name"?: string | null,"people_seen_at"?: string | null,"removed_at"?: string | null,"role"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "people_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "people"
      referencedColumns: ["id"]
    }
                  ]
                },"people_events": {
                  Row: {
                    "done_at": string,"done_by": string,"id": number,"kind": string,"person_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "done_at"?: string,"done_by": string,"id"?: never,"kind": string,"person_id": string
                  }
                  Update: {
                    "done_at"?: string,"done_by"?: string,"id"?: never,"kind"?: string,"person_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "people_events_done_by_fkey"
      columns: ["done_by"]
isOneToOne: false
      referencedRelation: "people"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "people_events_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "people"
      referencedColumns: ["id"]
    }
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": number,"p256dh": string,"person_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: never,"p256dh": string,"person_id": string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: never,"p256dh"?: string,"person_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "people"
      referencedColumns: ["id"]
    }
                  ]
                },"stages": {
                  Row: {
                    "id": number,"label": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"label": string,"position": number
                  }
                  Update: {
                    "id"?: never,"label"?: string,"position"?: number
                  }
                  Relationships: [
                    
                  ]
                },"status_changes": {
                  Row: {
                    "changed_at": string,"changed_by": string,"id": number,"label": string,"note": string | null,"pushed_at": string | null,"stage_id": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by": string,"id"?: never,"label": string,"note"?: string | null,"pushed_at"?: string | null,"stage_id"?: number | null
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string,"id"?: never,"label"?: string,"note"?: string | null,"pushed_at"?: string | null,"stage_id"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "status_changes_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "people"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "status_changes_stage_id_fkey"
      columns: ["stage_id"]
isOneToOne: false
      referencedRelation: "stages"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_person":
{ Args: { "email": string,"name": string,"role": string }; Returns: undefined
                           },
"check_email":
{ Args: { "email": string }; Returns: string
                           },
"check_status":
{ Args: Record<PropertyKey, never>; Returns: {
              "change_id": number,"closed": boolean,"notes_changed_at": string
            }[]
                           },
"claim_setup":
{ Args: { "name": string }; Returns: string
                           },
"close_page":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"finish_setup":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"get_share_link":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"get_status":
{ Args: Record<PropertyKey, never>; Returns: {
              "arrived_at": string,"baby_name": string,"born_at": string,"born_on": string,"change_id": number,"changed_at": string,"changed_by": string,"closed": boolean,"current_index": number,"due_date": string,"lat": number,"lng": number,"moon_sign": string,"note": string,"note_count": number,"notes": Json,"notes_changed_at": string,"page_name": string,"photo_alt": string,"photo_path": string,"place_name": string,"rising_sign": string,"role": string,"stage": string,"stages": (string)[],"sun_sign": string,"time_zone": string,"update_at": string,"update_body": string,"update_by": string,"weight_oz": number,"you": string
            }[]
                           },
"hide_note":
{ Args: { "note_id": number }; Returns: undefined
                           },
"join":
{ Args: { "link_secret"?: string,"name"?: string }; Returns: {
              "first_join": boolean,"page_name": string,"role": string,"you": string
            }[]
                           },
"list_notes":
{ Args: { "before_id"?: number,"only_hidden"?: boolean }; Returns: {
              "body": string,"by": string,"created_at": string,"hidden": boolean,"hidden_total": number,"id": number,"kind": string,"older": number,"total": number
            }[]
                           },
"list_people":
{ Args: Record<PropertyKey, never>; Returns: {
              "added_by": string,"email": string,"id": string,"is_you": boolean,"joined_at": string,"name": string,"role": string
            }[]
                           },
"make_new_link":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"next_stage":
{ Args: { "note"?: string }; Returns: undefined
                           },
"photo_role_ok":
{ Args: { "min_role": string }; Returns: boolean
                           },
"ping":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"post_note":
{ Args: { "body": string }; Returns: undefined
                           },
"post_update":
{ Args: { "body": string }; Returns: undefined
                           },
"previous_stage":
{ Args: { "note"?: string }; Returns: undefined
                           },
"remove_person":
{ Args: { "person_id": string }; Returns: undefined
                           },
"remove_photo":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"remove_push_subscription":
{ Args: { "endpoint": string }; Returns: undefined
                           },
"save_details":
{ Args: { "born_at"?: string,"born_on"?: string,"lat"?: number,"lng"?: number,"moon_sign"?: string,"name"?: string,"place_name"?: string,"rising_sign"?: string,"sun_sign"?: string,"time_zone"?: string,"weight_oz"?: number }; Returns: undefined
                           },
"save_photo":
{ Args: { "alt": string,"path": string }; Returns: string
                           },
"save_push_subscription":
{ Args: { "auth": string,"endpoint": string,"p256dh": string }; Returns: undefined
                           },
"save_settings":
{ Args: { "due_date"?: string,"lat"?: number,"lng"?: number,"name": string,"place_name"?: string,"time_zone"?: string }; Returns: undefined
                           },
"save_stages":
{ Args: { "stages": (string)[] }; Returns: undefined
                           },
"setup_open":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"show_note":
{ Args: { "note_id": number }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
