
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "attendance": {
                  Row: {
                    "child_id": string,"event_id": string,"recorded_at": string,"recorded_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"event_id": string,"recorded_at"?: string,"recorded_by"?: string | null,"status": string
                  }
                  Update: {
                    "child_id"?: string,"event_id"?: string,"recorded_at"?: string,"recorded_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"changes": Json | null,"created_at": string,"id": number,"row_id": string | null,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"changes"?: Json | null,"created_at"?: string,"id"?: never,"row_id"?: string | null,"table_name": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"changes"?: Json | null,"created_at"?: string,"id"?: never,"row_id"?: string | null,"table_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"award_applications": {
                  Row: {
                    "awarded_on": string | null,"capstone_summary": string,"capstone_title": string,"child_id": string,"created_at": string,"id": string,"panel_note": string | null,"presentation_at": string | null,"status": string,"submitted_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "awarded_on"?: string | null,"capstone_summary"?: string,"capstone_title"?: string,"child_id": string,"created_at"?: string,"id"?: string,"panel_note"?: string | null,"presentation_at"?: string | null,"status"?: string,"submitted_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "awarded_on"?: string | null,"capstone_summary"?: string,"capstone_title"?: string,"child_id"?: string,"created_at"?: string,"id"?: string,"panel_note"?: string | null,"presentation_at"?: string | null,"status"?: string,"submitted_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "award_applications_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    }
                  ]
                },"award_evidence": {
                  Row: {
                    "application_id": string,"requirement_id": number,"statement": string,"verified_at": string | null,"verified_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "application_id": string,"requirement_id": number,"statement"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Update: {
                    "application_id"?: string,"requirement_id"?: number,"statement"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "award_evidence_application_id_fkey"
      columns: ["application_id"]
isOneToOne: false
      referencedRelation: "award_applications"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "award_evidence_requirement_id_fkey"
      columns: ["requirement_id"]
isOneToOne: false
      referencedRelation: "award_requirements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "award_evidence_verified_by_fkey"
      columns: ["verified_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"award_requirements": {
                  Row: {
                    "description": string,"evidence": string,"id": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"evidence": string,"id": number,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "description"?: string,"evidence"?: string,"id"?: number,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"award_reviews": {
                  Row: {
                    "application_id": string,"comments": string,"created_at": string,"decision": string,"reviewer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "application_id": string,"comments": string,"created_at"?: string,"decision": string,"reviewer_id"?: string
                  }
                  Update: {
                    "application_id"?: string,"comments"?: string,"created_at"?: string,"decision"?: string,"reviewer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "award_reviews_application_id_fkey"
      columns: ["application_id"]
isOneToOne: false
      referencedRelation: "award_applications"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "award_reviews_reviewer_id_fkey"
      columns: ["reviewer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"badge_assignments": {
                  Row: {
                    "assigned_by": string | null,"badge_id": string,"child_id": string,"created_at": string,"id": string,"level_id": number | null,"stage": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_by"?: string | null,"badge_id": string,"child_id": string,"created_at"?: string,"id"?: string,"level_id"?: number | null,"stage": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_by"?: string | null,"badge_id"?: string,"child_id"?: string,"created_at"?: string,"id"?: string,"level_id"?: number | null,"stage"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "badge_assignments_assigned_by_fkey"
      columns: ["assigned_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "badge_assignments_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "badge_assignments_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "badge_assignments_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    }
                  ]
                },"badge_categories": {
                  Row: {
                    "color": string,"description": string,"id": number,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color": string,"description": string,"id": number,"name": string,"slug": string
                  }
                  Update: {
                    "color"?: string,"description"?: string,"id"?: number,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"badge_meeting_children": {
                  Row: {
                    "attended": boolean,"child_id": string,"earned": boolean,"meeting_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attended"?: boolean,"child_id": string,"earned"?: boolean,"meeting_id": string
                  }
                  Update: {
                    "attended"?: boolean,"child_id"?: string,"earned"?: boolean,"meeting_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "badge_meeting_children_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "badge_meeting_children_meeting_id_fkey"
      columns: ["meeting_id"]
isOneToOne: false
      referencedRelation: "badge_meetings"
      referencedColumns: ["id"]
    }
                  ]
                },"badge_meetings": {
                  Row: {
                    "badge_id": string | null,"created_at": string,"created_by": string | null,"group_id": string,"id": string,"met_on": string,"notes": string,"stage": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "badge_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"group_id": string,"id"?: string,"met_on": string,"notes"?: string,"stage"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "badge_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"group_id"?: string,"id"?: string,"met_on"?: string,"notes"?: string,"stage"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "badge_meetings_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "badge_meetings_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "badge_meetings_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "badge_meetings_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"badge_requirement_completions": {
                  Row: {
                    "assignment_id": string,"completed_at": string,"note": string,"recorded_by": string | null,"requirement_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"completed_at"?: string,"note"?: string,"recorded_by"?: string | null,"requirement_id": string
                  }
                  Update: {
                    "assignment_id"?: string,"completed_at"?: string,"note"?: string,"recorded_by"?: string | null,"requirement_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "badge_requirement_completions_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "badge_assignments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "badge_requirement_completions_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "badge_requirement_completions_requirement_id_fkey"
      columns: ["requirement_id"]
isOneToOne: false
      referencedRelation: "badge_requirements"
      referencedColumns: ["id"]
    }
                  ]
                },"badge_requirements": {
                  Row: {
                    "badge_id": string,"body": string,"details": string,"file_name": string | null,"file_path": string | null,"id": string,"kind": string,"level_id": number | null,"position": number,"retired": boolean,"stage": string
                  }
                  ComputedFields: never
                  Insert: {
                    "badge_id": string,"body": string,"details"?: string,"file_name"?: string | null,"file_path"?: string | null,"id"?: string,"kind"?: string,"level_id"?: number | null,"position": number,"retired"?: boolean,"stage": string
                  }
                  Update: {
                    "badge_id"?: string,"body"?: string,"details"?: string,"file_name"?: string | null,"file_path"?: string | null,"id"?: string,"kind"?: string,"level_id"?: number | null,"position"?: number,"retired"?: boolean,"stage"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "badge_requirements_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "badge_requirements_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    }
                  ]
                },"badges": {
                  Row: {
                    "activities": (string)[],"approval_notes": string,"artwork_path": string | null,"assessment": string,"category_id": number,"created_at": string,"description": string,"discussion": string,"extensions": (string)[],"id": string,"lesson": (string)[],"lesson_minutes": number,"level_ids": (number)[],"materials": (string)[],"max_age": number,"min_age": number,"motif": string,"name": string,"objectives": (string)[],"pillar_key": string,"preparation": string,"related_slugs": (string)[],"safety": string,"slug": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activities"?: (string)[],"approval_notes"?: string,"artwork_path"?: string | null,"assessment"?: string,"category_id": number,"created_at"?: string,"description": string,"discussion"?: string,"extensions"?: (string)[],"id"?: string,"lesson"?: (string)[],"lesson_minutes"?: number,"level_ids": (number)[],"materials"?: (string)[],"max_age": number,"min_age": number,"motif": string,"name": string,"objectives"?: (string)[],"pillar_key": string,"preparation"?: string,"related_slugs"?: (string)[],"safety"?: string,"slug": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "activities"?: (string)[],"approval_notes"?: string,"artwork_path"?: string | null,"assessment"?: string,"category_id"?: number,"created_at"?: string,"description"?: string,"discussion"?: string,"extensions"?: (string)[],"id"?: string,"lesson"?: (string)[],"lesson_minutes"?: number,"level_ids"?: (number)[],"materials"?: (string)[],"max_age"?: number,"min_age"?: number,"motif"?: string,"name"?: string,"objectives"?: (string)[],"pillar_key"?: string,"preparation"?: string,"related_slugs"?: (string)[],"safety"?: string,"slug"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "badges_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "badge_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "badges_pillar_key_fkey"
      columns: ["pillar_key"]
isOneToOne: false
      referencedRelation: "pillars"
      referencedColumns: ["key"]
    }
                  ]
                },"cart_items": {
                  Row: {
                    "created_at": string,"earned_badge_id": string | null,"id": string,"quantity": number,"user_id": string,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"earned_badge_id"?: string | null,"id"?: string,"quantity": number,"user_id"?: string,"variant_id": string
                  }
                  Update: {
                    "created_at"?: string,"earned_badge_id"?: string | null,"id"?: string,"quantity"?: number,"user_id"?: string,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cart_items_earned_badge_id_fkey"
      columns: ["earned_badge_id"]
isOneToOne: false
      referencedRelation: "earned_badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cart_items_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cart_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"certificates": {
                  Row: {
                    "child_id": string,"detail": string,"id": string,"issued_on": string,"kind": string,"number": string,"source_id": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"detail"?: string,"id"?: string,"issued_on"?: string,"kind": string,"number"?: string,"source_id"?: string | null,"title": string
                  }
                  Update: {
                    "child_id"?: string,"detail"?: string,"id"?: string,"issued_on"?: string,"kind"?: string,"number"?: string,"source_id"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "certificates_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    }
                  ]
                },"child_health": {
                  Row: {
                    "allergies": string,"child_id": string,"medical_notes": string,"share_with_leaders": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allergies"?: string,"child_id": string,"medical_notes"?: string,"share_with_leaders"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "allergies"?: string,"child_id"?: string,"medical_notes"?: string,"share_with_leaders"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "child_health_child_id_fkey"
      columns: ["child_id"]
isOneToOne: true
      referencedRelation: "children"
      referencedColumns: ["id"]
    }
                  ]
                },"children": {
                  Row: {
                    "auth_user_id": string | null,"birth_date": string,"created_at": string,"family_id": string,"first_name": string,"grade": string | null,"id": string,"last_name": string,"level_id": number | null,"photo_path": string | null,"updated_at": string,"username": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_user_id"?: string | null,"birth_date": string,"created_at"?: string,"family_id": string,"first_name": string,"grade"?: string | null,"id"?: string,"last_name"?: string,"level_id"?: number | null,"photo_path"?: string | null,"updated_at"?: string,"username"?: string | null
                  }
                  Update: {
                    "auth_user_id"?: string | null,"birth_date"?: string,"created_at"?: string,"family_id"?: string,"first_name"?: string,"grade"?: string | null,"id"?: string,"last_name"?: string,"level_id"?: number | null,"photo_path"?: string | null,"updated_at"?: string,"username"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "children_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "families"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "children_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    }
                  ]
                },"communication_channels": {
                  Row: {
                    "archived": boolean,"audience": string,"created_at": string,"group_id": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"audience": string,"created_at"?: string,"group_id": string,"id"?: string,"name": string
                  }
                  Update: {
                    "archived"?: boolean,"audience"?: string,"created_at"?: string,"group_id"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "communication_channels_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "communication_channels_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"consent_records": {
                  Row: {
                    "child_id": string,"granted_at": string,"granted_by": string | null,"id": string,"kind": string,"policy_version": string,"revoked_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"granted_at"?: string,"granted_by"?: string | null,"id"?: string,"kind": string,"policy_version": string,"revoked_at"?: string | null
                  }
                  Update: {
                    "child_id"?: string,"granted_at"?: string,"granted_by"?: string | null,"id"?: string,"kind"?: string,"policy_version"?: string,"revoked_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "consent_records_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consent_records_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_messages": {
                  Row: {
                    "body": string,"created_at": string,"email": string,"id": string,"name": string,"status": string,"topic": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"email": string,"id"?: string,"name": string,"status"?: string,"topic": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"email"?: string,"id"?: string,"name"?: string,"status"?: string,"topic"?: string
                  }
                  Relationships: [
                    
                  ]
                },"content_versions": {
                  Row: {
                    "changed_by": string | null,"created_at": string,"data": NonNullable<Json>,"id": number,"row_id": string,"table_name": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_by"?: string | null,"created_at"?: string,"data": NonNullable<Json>,"id"?: never,"row_id": string,"table_name": string,"version": number
                  }
                  Update: {
                    "changed_by"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: never,"row_id"?: string,"table_name"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"curriculum_activities": {
                  Row: {
                    "completion": string,"differentiation": string,"extensions": (string)[],"id": string,"instructions": (string)[],"level_id": number,"materials": (string)[],"minutes": number,"objectives": (string)[],"pillar_key": string,"preparation": string,"purpose": string,"safety": string,"season": string,"slug": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completion": string,"differentiation"?: string,"extensions"?: (string)[],"id"?: string,"instructions": (string)[],"level_id": number,"materials": (string)[],"minutes": number,"objectives": (string)[],"pillar_key": string,"preparation": string,"purpose": string,"safety": string,"season"?: string,"slug": string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "completion"?: string,"differentiation"?: string,"extensions"?: (string)[],"id"?: string,"instructions"?: (string)[],"level_id"?: number,"materials"?: (string)[],"minutes"?: number,"objectives"?: (string)[],"pillar_key"?: string,"preparation"?: string,"purpose"?: string,"safety"?: string,"season"?: string,"slug"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "curriculum_activities_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "curriculum_activities_pillar_key_fkey"
      columns: ["pillar_key"]
isOneToOne: false
      referencedRelation: "pillars"
      referencedColumns: ["key"]
    }
                  ]
                },"data_requests": {
                  Row: {
                    "child_id": string | null,"completed_at": string | null,"created_at": string,"id": string,"kind": string,"note": string,"requested_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"note"?: string,"requested_by"?: string | null,"status"?: string
                  }
                  Update: {
                    "child_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"note"?: string,"requested_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "data_requests_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "data_requests_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"earned_badges": {
                  Row: {
                    "approved_by": string | null,"badge_id": string,"badge_name": string,"child_id": string,"earned_on": string,"group_id": string | null,"group_name": string | null,"id": string,"patch_status": string,"requirements_snapshot": NonNullable<Json>,"stage": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_by"?: string | null,"badge_id": string,"badge_name": string,"child_id": string,"earned_on"?: string,"group_id"?: string | null,"group_name"?: string | null,"id"?: string,"patch_status"?: string,"requirements_snapshot": NonNullable<Json>,"stage": string
                  }
                  Update: {
                    "approved_by"?: string | null,"badge_id"?: string,"badge_name"?: string,"child_id"?: string,"earned_on"?: string,"group_id"?: string | null,"group_name"?: string | null,"id"?: string,"patch_status"?: string,"requirements_snapshot"?: NonNullable<Json>,"stage"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "earned_badges_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "earned_badges_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "earned_badges_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "earned_badges_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "earned_badges_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"elders": {
                  Row: {
                    "joined_at": string,"steps": (string)[],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "joined_at"?: string,"steps"?: (string)[],"user_id": string
                  }
                  Update: {
                    "joined_at"?: string,"steps"?: (string)[],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "elders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"emergency_contacts": {
                  Row: {
                    "child_id": string,"created_at": string,"id": string,"name": string,"phone": string,"relationship": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"created_at"?: string,"id"?: string,"name": string,"phone": string,"relationship": string
                  }
                  Update: {
                    "child_id"?: string,"created_at"?: string,"id"?: string,"name"?: string,"phone"?: string,"relationship"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "emergency_contacts_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    }
                  ]
                },"error_events": {
                  Row: {
                    "fingerprint": string,"first_at": string,"id": string,"last_at": string,"message": string,"path": string,"resolved_at": string | null,"source": string,"times": number
                  }
                  ComputedFields: never
                  Insert: {
                    "fingerprint": string,"first_at"?: string,"id"?: string,"last_at"?: string,"message": string,"path"?: string,"resolved_at"?: string | null,"source": string,"times"?: number
                  }
                  Update: {
                    "fingerprint"?: string,"first_at"?: string,"id"?: string,"last_at"?: string,"message"?: string,"path"?: string,"resolved_at"?: string | null,"source"?: string,"times"?: number
                  }
                  Relationships: [
                    
                  ]
                },"event_registrations": {
                  Row: {
                    "absence_note": string,"child_id": string,"created_at": string,"event_id": string,"id": string,"permission_at": string | null,"permission_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "absence_note"?: string,"child_id": string,"created_at"?: string,"event_id": string,"id"?: string,"permission_at"?: string | null,"permission_by"?: string | null,"status": string
                  }
                  Update: {
                    "absence_note"?: string,"child_id"?: string,"created_at"?: string,"event_id"?: string,"id"?: string,"permission_at"?: string | null,"permission_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_registrations_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_registrations_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_registrations_permission_by_fkey"
      columns: ["permission_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "cancel_reason": string | null,"capacity": number | null,"created_at": string,"created_by": string | null,"description": string,"ends_at": string,"group_id": string | null,"id": string,"is_public": boolean,"kind": string,"level_ids": (number)[],"location": string,"requires_permission": boolean,"safety_info": string,"starts_at": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_reason"?: string | null,"capacity"?: number | null,"created_at"?: string,"created_by"?: string | null,"description"?: string,"ends_at": string,"group_id"?: string | null,"id"?: string,"is_public"?: boolean,"kind": string,"level_ids"?: (number)[],"location": string,"requires_permission"?: boolean,"safety_info"?: string,"starts_at": string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "cancel_reason"?: string | null,"capacity"?: number | null,"created_at"?: string,"created_by"?: string | null,"description"?: string,"ends_at"?: string,"group_id"?: string | null,"id"?: string,"is_public"?: boolean,"kind"?: string,"level_ids"?: (number)[],"location"?: string,"requires_permission"?: boolean,"safety_info"?: string,"starts_at"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"families": {
                  Row: {
                    "created_at": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"family_invitations": {
                  Row: {
                    "created_at": string,"created_by": string | null,"expires_at": string,"family_id": string,"token": string,"used_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"family_id": string,"token"?: string,"used_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"family_id"?: string,"token"?: string,"used_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "family_invitations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "family_invitations_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "families"
      referencedColumns: ["id"]
    }
                  ]
                },"group_applications": {
                  Row: {
                    "agreed_safeguarding": boolean,"agreed_standards": boolean,"applicant_id": string,"assistant_leaders": string,"city": string,"contact_email": string,"contact_phone": string,"created_at": string,"description": string,"expected_members": number,"group_id": string | null,"group_name": string,"id": string,"level_ids": (number)[],"meeting_schedule": string,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"state": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agreed_safeguarding": boolean,"agreed_standards": boolean,"applicant_id": string,"assistant_leaders"?: string,"city": string,"contact_email": string,"contact_phone": string,"created_at"?: string,"description": string,"expected_members": number,"group_id"?: string | null,"group_name": string,"id"?: string,"level_ids": (number)[],"meeting_schedule": string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"state": string,"status"?: string
                  }
                  Update: {
                    "agreed_safeguarding"?: boolean,"agreed_standards"?: boolean,"applicant_id"?: string,"assistant_leaders"?: string,"city"?: string,"contact_email"?: string,"contact_phone"?: string,"created_at"?: string,"description"?: string,"expected_members"?: number,"group_id"?: string | null,"group_name"?: string,"id"?: string,"level_ids"?: (number)[],"meeting_schedule"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"state"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "group_applications_applicant_id_fkey"
      columns: ["applicant_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_applications_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_applications_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_applications_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"group_invitations": {
                  Row: {
                    "created_at": string,"created_by": string | null,"expires_at": string,"group_id": string,"id": string,"note": string,"token": string,"used_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"group_id": string,"id"?: string,"note"?: string,"token"?: string,"used_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"group_id"?: string,"id"?: string,"note"?: string,"token"?: string,"used_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "group_invitations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_invitations_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_invitations_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"group_leaders": {
                  Row: {
                    "can_view_health": boolean,"created_at": string,"group_id": string,"id": string,"reviewed_by": string | null,"role": string,"screening_confirmed_at": string | null,"statement": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "can_view_health"?: boolean,"created_at"?: string,"group_id": string,"id"?: string,"reviewed_by"?: string | null,"role"?: string,"screening_confirmed_at"?: string | null,"statement"?: string,"status"?: string,"user_id": string
                  }
                  Update: {
                    "can_view_health"?: boolean,"created_at"?: string,"group_id"?: string,"id"?: string,"reviewed_by"?: string | null,"role"?: string,"screening_confirmed_at"?: string | null,"statement"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "group_leaders_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_leaders_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_leaders_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_leaders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"group_memberships": {
                  Row: {
                    "child_id": string,"created_at": string,"ended_on": string | null,"group_id": string,"id": string,"requested_by": string | null,"started_on": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"created_at"?: string,"ended_on"?: string | null,"group_id": string,"id"?: string,"requested_by"?: string | null,"started_on"?: string | null,"status"?: string
                  }
                  Update: {
                    "child_id"?: string,"created_at"?: string,"ended_on"?: string | null,"group_id"?: string,"id"?: string,"requested_by"?: string | null,"started_on"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "group_memberships_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_memberships_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_memberships_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_memberships_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"groups": {
                  Row: {
                    "accepting_members": boolean,"capacity": number,"city": string,"created_at": string,"description": string,"group_number": string,"id": string,"kind": string,"latitude": number | null,"level_ids": (number)[],"longitude": number | null,"meeting_place": string,"meeting_schedule": string,"name": string,"region_id": string | null,"slug": string,"state": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepting_members"?: boolean,"capacity"?: number,"city": string,"created_at"?: string,"description"?: string,"group_number"?: string,"id"?: string,"kind"?: string,"latitude"?: number | null,"level_ids"?: (number)[],"longitude"?: number | null,"meeting_place"?: string,"meeting_schedule"?: string,"name": string,"region_id"?: string | null,"slug": string,"state": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "accepting_members"?: boolean,"capacity"?: number,"city"?: string,"created_at"?: string,"description"?: string,"group_number"?: string,"id"?: string,"kind"?: string,"latitude"?: number | null,"level_ids"?: (number)[],"longitude"?: number | null,"meeting_place"?: string,"meeting_schedule"?: string,"name"?: string,"region_id"?: string | null,"slug"?: string,"state"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "groups_region_id_fkey"
      columns: ["region_id"]
isOneToOne: false
      referencedRelation: "regions"
      referencedColumns: ["id"]
    }
                  ]
                },"guardians": {
                  Row: {
                    "created_at": string,"family_id": string,"is_primary": boolean,"relationship": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"family_id": string,"is_primary"?: boolean,"relationship"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"family_id"?: string,"is_primary"?: boolean,"relationship"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guardians_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "families"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guardians_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"guidebook_drafts": {
                  Row: {
                    "base": string,"data": NonNullable<Json>,"guidebook_id": string,"updated_at": string,"updated_by": string | null,"version": number,"waiting": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "base": string,"data": NonNullable<Json>,"guidebook_id": string,"updated_at"?: string,"updated_by"?: string | null,"version"?: number,"waiting"?: boolean
                  }
                  Update: {
                    "base"?: string,"data"?: NonNullable<Json>,"guidebook_id"?: string,"updated_at"?: string,"updated_by"?: string | null,"version"?: number,"waiting"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "guidebook_drafts_guidebook_id_fkey"
      columns: ["guidebook_id"]
isOneToOne: true
      referencedRelation: "guidebooks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guidebook_drafts_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"guidebook_progress": {
                  Row: {
                    "child_id": string,"completed_at": string,"section_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"completed_at"?: string,"section_id": string
                  }
                  Update: {
                    "child_id"?: string,"completed_at"?: string,"section_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guidebook_progress_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guidebook_progress_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "guidebook_sections"
      referencedColumns: ["id"]
    }
                  ]
                },"guidebook_sections": {
                  Row: {
                    "body": string,"guidebook_id": string,"id": string,"kind": string,"position": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"guidebook_id": string,"id"?: string,"kind": string,"position": number,"title": string
                  }
                  Update: {
                    "body"?: string,"guidebook_id"?: string,"id"?: string,"kind"?: string,"position"?: number,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guidebook_sections_guidebook_id_fkey"
      columns: ["guidebook_id"]
isOneToOne: false
      referencedRelation: "guidebooks"
      referencedColumns: ["id"]
    }
                  ]
                },"guidebooks": {
                  Row: {
                    "audience": string,"cover_path": string | null,"edition": string,"id": string,"kind": string,"level_id": number | null,"reviewed_by": string | null,"reviewed_on": string | null,"slug": string,"status": string,"summary": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audience": string,"cover_path"?: string | null,"edition"?: string,"id"?: string,"kind"?: string,"level_id"?: number | null,"reviewed_by"?: string | null,"reviewed_on"?: string | null,"slug": string,"status"?: string,"summary": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "audience"?: string,"cover_path"?: string | null,"edition"?: string,"id"?: string,"kind"?: string,"level_id"?: number | null,"reviewed_by"?: string | null,"reviewed_on"?: string | null,"slug"?: string,"status"?: string,"summary"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guidebooks_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    }
                  ]
                },"journal_entries": {
                  Row: {
                    "body": string,"child_id": string,"created_at": string,"entry_date": string,"id": string,"season": string | null,"share_with_leader": boolean,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"child_id": string,"created_at"?: string,"entry_date"?: string,"id"?: string,"season"?: string | null,"share_with_leader"?: boolean,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"child_id"?: string,"created_at"?: string,"entry_date"?: string,"id"?: string,"season"?: string | null,"share_with_leader"?: boolean,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "journal_entries_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    }
                  ]
                },"level_history": {
                  Row: {
                    "child_id": string,"created_at": string,"decided_by": string | null,"id": string,"level_id": number,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"created_at"?: string,"decided_by"?: string | null,"id"?: string,"level_id": number,"reason"?: string
                  }
                  Update: {
                    "child_id"?: string,"created_at"?: string,"decided_by"?: string | null,"id"?: string,"level_id"?: number,"reason"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "level_history_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "level_history_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "level_history_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "levels"
      referencedColumns: ["id"]
    }
                  ]
                },"levels": {
                  Row: {
                    "advancement_expectations": (string)[],"artwork_path": string | null,"audience": string,"color": string,"description": string,"grades": string,"id": number,"leadership_opportunities": (string)[],"learning_objectives": (string)[],"mascot": string,"max_age": number,"min_age": number,"motif": string,"name": string,"outdoor_challenges": (string)[],"practical_skills": (string)[],"seasonal_activities": (string)[],"service_opportunities": (string)[],"slug": string,"tagline": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "advancement_expectations"?: (string)[],"artwork_path"?: string | null,"audience"?: string,"color": string,"description": string,"grades": string,"id": number,"leadership_opportunities"?: (string)[],"learning_objectives"?: (string)[],"mascot"?: string,"max_age": number,"min_age": number,"motif": string,"name": string,"outdoor_challenges"?: (string)[],"practical_skills"?: (string)[],"seasonal_activities"?: (string)[],"service_opportunities"?: (string)[],"slug": string,"tagline": string,"updated_at"?: string
                  }
                  Update: {
                    "advancement_expectations"?: (string)[],"artwork_path"?: string | null,"audience"?: string,"color"?: string,"description"?: string,"grades"?: string,"id"?: number,"leadership_opportunities"?: (string)[],"learning_objectives"?: (string)[],"mascot"?: string,"max_age"?: number,"min_age"?: number,"motif"?: string,"name"?: string,"outdoor_challenges"?: (string)[],"practical_skills"?: (string)[],"seasonal_activities"?: (string)[],"service_opportunities"?: (string)[],"slug"?: string,"tagline"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"membership_plans": {
                  Row: {
                    "active": boolean,"audience": string,"billing": string,"description": string,"id": string,"name": string,"price_cents": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"audience": string,"billing": string,"description"?: string,"id"?: string,"name": string,"price_cents": number,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"audience"?: string,"billing"?: string,"description"?: string,"id"?: string,"name"?: string,"price_cents"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"messages": {
                  Row: {
                    "author_child_id": string | null,"author_id": string | null,"author_name": string,"body": string,"channel_id": string,"created_at": string,"id": string,"reviewed_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_child_id"?: string | null,"author_id"?: string | null,"author_name"?: string,"body": string,"channel_id": string,"created_at"?: string,"id"?: string,"reviewed_by"?: string | null,"status"?: string
                  }
                  Update: {
                    "author_child_id"?: string | null,"author_id"?: string | null,"author_name"?: string,"body"?: string,"channel_id"?: string,"created_at"?: string,"id"?: string,"reviewed_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_author_child_id_fkey"
      columns: ["author_child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_channel_id_fkey"
      columns: ["channel_id"]
isOneToOne: false
      referencedRelation: "communication_channels"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_reports": {
                  Row: {
                    "created_at": string,"group_id": string | null,"id": string,"message_id": string | null,"photo_id": string | null,"reason": string,"reporter_id": string | null,"resolution": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"group_id"?: string | null,"id"?: string,"message_id"?: string | null,"photo_id"?: string | null,"reason": string,"reporter_id"?: string | null,"resolution"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"group_id"?: string | null,"id"?: string,"message_id"?: string | null,"photo_id"?: string | null,"reason"?: string,"reporter_id"?: string | null,"resolution"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_reports_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_reports_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_reports_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_reports_photo_id_fkey"
      columns: ["photo_id"]
isOneToOne: false
      referencedRelation: "photos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_reports_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "created_at": string,"href": string | null,"id": string,"read_at": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"href"?: string | null,"id"?: string,"read_at"?: string | null,"title": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"href"?: string | null,"id"?: string,"read_at"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "description": string,"earned_badge_id": string | null,"id": string,"order_id": string,"quantity": number,"unit_cents": number,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"earned_badge_id"?: string | null,"id"?: string,"order_id": string,"quantity": number,"unit_cents": number,"variant_id"?: string | null
                  }
                  Update: {
                    "description"?: string,"earned_badge_id"?: string | null,"id"?: string,"order_id"?: string,"quantity"?: number,"unit_cents"?: number,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_earned_badge_id_fkey"
      columns: ["earned_badge_id"]
isOneToOne: false
      referencedRelation: "earned_badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "created_at": string,"currency": string,"id": string,"number": number,"refunded_cents": number,"shipping": Json | null,"shipping_cents": number,"status": string,"stripe_payment_intent": string | null,"stripe_session_id": string | null,"subtotal_cents": number,"total_cents": number,"tracking": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"id"?: string,"number"?: never,"refunded_cents"?: number,"shipping"?: Json | null,"shipping_cents"?: number,"status"?: string,"stripe_payment_intent"?: string | null,"stripe_session_id"?: string | null,"subtotal_cents": number,"total_cents": number,"tracking"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"id"?: string,"number"?: never,"refunded_cents"?: number,"shipping"?: Json | null,"shipping_cents"?: number,"status"?: string,"stripe_payment_intent"?: string | null,"stripe_session_id"?: string | null,"subtotal_cents"?: number,"total_cents"?: number,"tracking"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organization_settings": {
                  Row: {
                    "contact_email": string | null,"group_registration_open": boolean,"id": boolean,"name": string,"safeguarding_statement": string | null,"shipping_cents": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_email"?: string | null,"group_registration_open"?: boolean,"id"?: boolean,"name"?: string,"safeguarding_statement"?: string | null,"shipping_cents"?: number,"updated_at"?: string
                  }
                  Update: {
                    "contact_email"?: string | null,"group_registration_open"?: boolean,"id"?: boolean,"name"?: string,"safeguarding_statement"?: string | null,"shipping_cents"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"payments": {
                  Row: {
                    "amount_cents": number,"created_at": string,"currency": string,"id": string,"kind": string,"order_id": string | null,"receipt_url": string | null,"status": string,"stripe_ref": string,"subscription_id": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"currency"?: string,"id"?: string,"kind": string,"order_id"?: string | null,"receipt_url"?: string | null,"status": string,"stripe_ref": string,"subscription_id"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"currency"?: string,"id"?: string,"kind"?: string,"order_id"?: string | null,"receipt_url"?: string | null,"status"?: string,"stripe_ref"?: string,"subscription_id"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_subscription_id_fkey"
      columns: ["subscription_id"]
isOneToOne: false
      referencedRelation: "subscriptions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"permissions": {
                  Row: {
                    "description": string,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"key": string
                  }
                  Update: {
                    "description"?: string,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"photo_albums": {
                  Row: {
                    "created_at": string,"created_by": string | null,"event_id": string | null,"group_id": string,"id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"event_id"?: string | null,"group_id": string,"id"?: string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"event_id"?: string | null,"group_id"?: string,"id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "photo_albums_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "photo_albums_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "photo_albums_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "photo_albums_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"photo_children": {
                  Row: {
                    "child_id": string,"photo_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "child_id": string,"photo_id": string
                  }
                  Update: {
                    "child_id"?: string,"photo_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "photo_children_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "photo_children_photo_id_fkey"
      columns: ["photo_id"]
isOneToOne: false
      referencedRelation: "photos"
      referencedColumns: ["id"]
    }
                  ]
                },"photos": {
                  Row: {
                    "album_id": string,"caption": string,"children_visible": boolean,"created_at": string,"id": string,"path": string,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "album_id": string,"caption"?: string,"children_visible"?: boolean,"created_at"?: string,"id"?: string,"path": string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "album_id"?: string,"caption"?: string,"children_visible"?: boolean,"created_at"?: string,"id"?: string,"path"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "photos_album_id_fkey"
      columns: ["album_id"]
isOneToOne: false
      referencedRelation: "photo_albums"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "photos_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pillars": {
                  Row: {
                    "description": string,"key": string,"name": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"key": string,"name": string,"position": number
                  }
                  Update: {
                    "description"?: string,"key"?: string,"name"?: string,"position"?: number
                  }
                  Relationships: [
                    
                  ]
                },"posts": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"group_id": string | null,"id": string,"is_public": boolean,"kind": string,"pinned": boolean,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"group_id"?: string | null,"id"?: string,"is_public"?: boolean,"kind": string,"pinned"?: boolean,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"group_id"?: string | null,"id"?: string,"is_public"?: boolean,"kind"?: string,"pinned"?: boolean,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"product_categories": {
                  Row: {
                    "id": number,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": number,"name": string,"slug": string
                  }
                  Update: {
                    "id"?: number,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"product_variants": {
                  Row: {
                    "active": boolean,"id": string,"name": string,"price_cents": number,"product_id": string,"sku": string,"stock": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"id"?: string,"name"?: string,"price_cents": number,"product_id": string,"sku": string,"stock"?: number,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"id"?: string,"name"?: string,"price_cents"?: number,"product_id"?: string,"sku"?: string,"stock"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "badge_id": string | null,"category_id": number,"created_at": string,"description": string,"id": string,"image_path": string | null,"name": string,"slug": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "badge_id"?: string | null,"category_id": number,"created_at"?: string,"description"?: string,"id"?: string,"image_path"?: string | null,"name": string,"slug": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "badge_id"?: string | null,"category_id"?: number,"created_at"?: string,"description"?: string,"id"?: string,"image_path"?: string | null,"name"?: string,"slug"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "product_categories"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"deactivated_at": string | null,"full_name": string,"id": string,"kind": string,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deactivated_at"?: string | null,"full_name"?: string,"id": string,"kind"?: string,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"deactivated_at"?: string | null,"full_name"?: string,"id"?: string,"kind"?: string,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"regions": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"research_sources": {
                  Row: {
                    "age_groups": string,"areas_informed": string,"author": string,"id": string,"ideas": string,"publication": string,"review_status": string,"title": string,"updated_at": string,"url": string,"usage_notes": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age_groups": string,"areas_informed": string,"author": string,"id"?: string,"ideas": string,"publication": string,"review_status"?: string,"title": string,"updated_at"?: string,"url": string,"usage_notes": string
                  }
                  Update: {
                    "age_groups"?: string,"areas_informed"?: string,"author"?: string,"id"?: string,"ideas"?: string,"publication"?: string,"review_status"?: string,"title"?: string,"updated_at"?: string,"url"?: string,"usage_notes"?: string
                  }
                  Relationships: [
                    
                  ]
                },"role_assignments": {
                  Row: {
                    "created_at": string,"id": string,"region_id": string | null,"role_key": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"region_id"?: string | null,"role_key": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"region_id"?: string | null,"role_key"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "role_assignments_region_id_fkey"
      columns: ["region_id"]
isOneToOne: false
      referencedRelation: "regions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "role_assignments_role_key_fkey"
      columns: ["role_key"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "role_assignments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"role_permissions": {
                  Row: {
                    "permission_key": string,"role_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "permission_key": string,"role_key": string
                  }
                  Update: {
                    "permission_key"?: string,"role_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "role_permissions_permission_key_fkey"
      columns: ["permission_key"]
isOneToOne: false
      referencedRelation: "permissions"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "role_permissions_role_key_fkey"
      columns: ["role_key"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["key"]
    }
                  ]
                },"roles": {
                  Row: {
                    "description": string,"key": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"key": string,"name": string
                  }
                  Update: {
                    "description"?: string,"key"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"service_projects": {
                  Row: {
                    "created_at": string,"description": string,"goal_hours": number | null,"group_id": string | null,"id": string,"is_great_forest_project": boolean,"title": string,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"goal_hours"?: number | null,"group_id"?: string | null,"id"?: string,"is_great_forest_project"?: boolean,"title": string,"year"?: number
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"goal_hours"?: number | null,"group_id"?: string | null,"id"?: string,"is_great_forest_project"?: boolean,"title"?: string,"year"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_projects_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_projects_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"service_submissions": {
                  Row: {
                    "category": string,"child_id": string | null,"created_at": string,"description": string,"document_path": string | null,"family_id": string,"group_id": string,"hours": number,"id": string,"project_id": string | null,"project_name": string,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"served_on": string,"status": string,"submitted_by": string | null,"volunteer_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"child_id"?: string | null,"created_at"?: string,"description"?: string,"document_path"?: string | null,"family_id": string,"group_id": string,"hours": number,"id"?: string,"project_id"?: string | null,"project_name": string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"served_on": string,"status"?: string,"submitted_by"?: string | null,"volunteer_name": string
                  }
                  Update: {
                    "category"?: string,"child_id"?: string | null,"created_at"?: string,"description"?: string,"document_path"?: string | null,"family_id"?: string,"group_id"?: string,"hours"?: number,"id"?: string,"project_id"?: string | null,"project_name"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"served_on"?: string,"status"?: string,"submitted_by"?: string | null,"volunteer_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_submissions_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_submissions_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "families"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_submissions_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "group_directory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_submissions_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_submissions_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "service_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_submissions_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_submissions_submitted_by_fkey"
      columns: ["submitted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"site_page_drafts": {
                  Row: {
                    "data": NonNullable<Json>,"page_id": string,"updated_at": string,"updated_by": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "data": NonNullable<Json>,"page_id": string,"updated_at"?: string,"updated_by"?: string | null,"version"?: number
                  }
                  Update: {
                    "data"?: NonNullable<Json>,"page_id"?: string,"updated_at"?: string,"updated_by"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "site_page_drafts_page_id_fkey"
      columns: ["page_id"]
isOneToOne: true
      referencedRelation: "site_pages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "site_page_drafts_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"site_page_versions": {
                  Row: {
                    "created_at": string,"data": NonNullable<Json>,"id": number,"page_id": string,"published_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"data": NonNullable<Json>,"id"?: never,"page_id": string,"published_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"data"?: NonNullable<Json>,"id"?: never,"page_id"?: string,"published_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "site_page_versions_page_id_fkey"
      columns: ["page_id"]
isOneToOne: false
      referencedRelation: "site_pages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "site_page_versions_published_by_fkey"
      columns: ["published_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"site_pages": {
                  Row: {
                    "builtin": boolean,"created_at": string,"data": Json | null,"description": string,"id": string,"live_version": number,"menu": string,"path": string,"published_at": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "builtin"?: boolean,"created_at"?: string,"data"?: Json | null,"description"?: string,"id"?: string,"live_version"?: number,"menu"?: string,"path": string,"published_at"?: string | null,"title"?: string
                  }
                  Update: {
                    "builtin"?: boolean,"created_at"?: string,"data"?: Json | null,"description"?: string,"id"?: string,"live_version"?: number,"menu"?: string,"path"?: string,"published_at"?: string | null,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"stripe_events": {
                  Row: {
                    "done_at": string | null,"id": string,"processed_at": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "done_at"?: string | null,"id": string,"processed_at"?: string,"type": string
                  }
                  Update: {
                    "done_at"?: string | null,"id"?: string,"processed_at"?: string,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"subscriptions": {
                  Row: {
                    "cancel_at_period_end": boolean,"created_at": string,"current_period_end": string | null,"id": string,"plan_id": string,"status": string,"stripe_customer_id": string | null,"stripe_session_id": string | null,"stripe_subscription_id": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"id"?: string,"plan_id": string,"status"?: string,"stripe_customer_id"?: string | null,"stripe_session_id"?: string | null,"stripe_subscription_id"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"id"?: string,"plan_id"?: string,"status"?: string,"stripe_customer_id"?: string | null,"stripe_session_id"?: string | null,"stripe_subscription_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "membership_plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"traditions": {
                  Row: {
                    "description": string,"id": string,"month": number,"name": string,"position": number,"season": string,"slug": string,"summary": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"id"?: string,"month": number,"name": string,"position"?: number,"season": string,"slug": string,"summary": string,"updated_at"?: string
                  }
                  Update: {
                    "description"?: string,"id"?: string,"month"?: number,"name"?: string,"position"?: number,"season"?: string,"slug"?: string,"summary"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "group_directory": {
                  Row: {
                    "accepting_members": boolean,"city": string,"description": string,"group_number": string,"id": string,"latitude": number | null,"level_ids": (number)[],"longitude": number | null,"meeting_schedule": string,"name": string,"open_places": number | null,"region": string | null,"slug": string,"state": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "add_child":
{ Args: { "p_birth": string,"p_family": string,"p_first": string,"p_grade": string,"p_last": string,"p_level": number,"p_policy": string }; Returns: string
                           },
"add_photo":
{ Args: { "p_album": string,"p_caption": string,"p_children": (string)[],"p_path": string }; Returns: undefined
                           },
"apply_as_assistant":
{ Args: { "p_group": string,"p_statement": string }; Returns: undefined
                           },
"approve_badge":
{ Args: { "p_assignment": string }; Returns: string
                           },
"assign_badge":
{ Args: { "p_badge": string,"p_child": string,"p_stage": string }; Returns: string
                           },
"cancel_registration":
{ Args: { "p_child": string,"p_event": string }; Returns: undefined
                           },
"copy_guidebook":
{ Args: { "p_id": string }; Returns: string
                           },
"create_family":
{ Args: { "p_name": string }; Returns: string
                           },
"create_order":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"end_sessions":
{ Args: { "p_user": string }; Returns: undefined
                           },
"erase_child":
{ Args: { "p_request": string }; Returns: undefined
                           },
"join_family":
{ Args: { "p_relationship": string,"p_token": string }; Returns: string
                           },
"make_patches":
{ Args: { "p_price": number,"p_stock": number }; Returns: number
                           },
"moderate_message":
{ Args: { "p_id": string,"p_status": string }; Returns: undefined
                           },
"move_section":
{ Args: { "p_by": number,"p_id": string }; Returns: undefined
                           },
"notify_staff":
{ Args: { "p_href": string,"p_perm": string,"p_title": string }; Returns: undefined
                           },
"org_impact":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"publish_book":
{ Args: { "p_book": string,"p_version": number }; Returns: undefined
                           },
"publish_page":
{ Args: { "p_page": string,"p_version": number }; Returns: undefined
                           },
"record_attendance":
{ Args: { "p_child": string,"p_event": string,"p_status": string }; Returns: undefined
                           },
"record_error":
{ Args: { "p_fingerprint": string,"p_message": string,"p_path": string,"p_source": string }; Returns: undefined
                           },
"record_requirement":
{ Args: { "p_assignment": string,"p_done": boolean,"p_requirement": string }; Returns: undefined
                           },
"register_for_event":
{ Args: { "p_child": string,"p_event": string,"p_permission": boolean }; Returns: string
                           },
"release_order":
{ Args: { "p_order": string,"p_status": string }; Returns: undefined
                           },
"request_membership":
{ Args: { "p_child": string,"p_group": string,"p_token"?: string }; Returns: string
                           },
"restore_page_version":
{ Args: { "p_version": number }; Returns: string
                           },
"review_award":
{ Args: { "p_app": string,"p_comments": string,"p_decision": string }; Returns: string
                           },
"review_group_application":
{ Args: { "p_approve": boolean,"p_id": string,"p_kind": string,"p_note": string,"p_region": string,"p_screening": boolean }; Returns: string
                           },
"review_leader":
{ Args: { "p_health": boolean,"p_id": string,"p_screening": boolean,"p_status": string }; Returns: undefined
                           },
"review_membership":
{ Args: { "p_id": string,"p_status": string }; Returns: undefined
                           },
"review_service":
{ Args: { "p_approve": boolean,"p_id": string,"p_note": string }; Returns: undefined
                           },
"save_attendance":
{ Args: { "p_event": string,"p_marks": Json }; Returns: undefined
                           },
"save_award_evidence":
{ Args: { "p_app": string,"p_req": number,"p_statement": string }; Returns: undefined
                           },
"save_badge_meeting":
{ Args: { "p_attended": (string)[],"p_badge": string,"p_earned": (string)[],"p_group": string,"p_id": string,"p_met_on": string,"p_notes": string,"p_stage": string }; Returns: string
                           },
"save_book_draft":
{ Args: { "p_book": string,"p_data": Json,"p_version": number }; Returns: number
                           },
"save_page_draft":
{ Args: { "p_data": Json,"p_page": string,"p_version": number }; Returns: number
                           },
"schedule_award":
{ Args: { "p_app": string,"p_at": string }; Returns: undefined
                           },
"set_absence_note":
{ Args: { "p_child": string,"p_event": string,"p_note": string }; Returns: undefined
                           },
"set_account_active":
{ Args: { "p_active": boolean,"p_user": string }; Returns: undefined
                           },
"set_child_level":
{ Args: { "p_child": string,"p_level": number,"p_reason": string }; Returns: undefined
                           },
"set_consent":
{ Args: { "p_child": string,"p_granted": boolean,"p_kind": string,"p_policy": string }; Returns: undefined
                           },
"set_group_admin":
{ Args: { "p_group": string,"p_region": string,"p_status": string }; Returns: undefined
                           },
"set_order_status":
{ Args: { "p_order": string,"p_status": string,"p_tracking": string }; Returns: undefined
                           },
"sign_up_pass":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"start_award":
{ Args: { "p_child": string }; Returns: string
                           },
"submit_award":
{ Args: { "p_app": string,"p_summary": string,"p_title": string }; Returns: undefined
                           },
"take_slot":
{ Args: { "p_key": string,"p_max": number,"p_seconds": number }; Returns: boolean
                           },
"verify_award_evidence":
{ Args: { "p_app": string,"p_req": number }; Returns: undefined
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
