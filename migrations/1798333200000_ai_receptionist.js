export const up = (pgm) => {
  pgm.sql(`CREATE TABLE ai_knowledge_sources (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, source_uri TEXT,
    content TEXT NOT NULL, sha256 TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending_review','approved','rejected','archived')),
    uploaded_by TEXT NOT NULL, reviewed_by TEXT, reviewed_at TIMESTAMPTZ, review_note TEXT,
    created_at TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ NOT NULL
  )`);
  pgm.sql(`CREATE TABLE ai_knowledge_chunks (
    id TEXT PRIMARY KEY, source_id TEXT NOT NULL, ordinal INTEGER NOT NULL,
    content TEXT NOT NULL, start_offset INTEGER NOT NULL, end_offset INTEGER NOT NULL,
    CONSTRAINT ai_knowledge_chunks_source_ordinal_unique UNIQUE(source_id, ordinal),
    CONSTRAINT ai_knowledge_chunks_source_fk FOREIGN KEY(source_id) REFERENCES ai_knowledge_sources(id) ON DELETE CASCADE
  )`);
  pgm.sql(`CREATE TABLE ai_conversations (
    id TEXT PRIMARY KEY, visitor_key_hash TEXT, customer_user_id TEXT,
    language TEXT NOT NULL DEFAULT 'fa',
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed','escalated')),
    intent TEXT NOT NULL DEFAULT 'general_information',
    consent_recorded INTEGER NOT NULL DEFAULT 0 CHECK(consent_recorded IN (0,1)),
    created_at TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ NOT NULL
  )`);
  pgm.sql(`CREATE TABLE ai_messages (
    id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('visitor','assistant','system','tool')),
    content TEXT NOT NULL, source_ids_json TEXT NOT NULL DEFAULT '[]', created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT ai_messages_conversation_fk FOREIGN KEY(conversation_id) REFERENCES ai_conversations(id) ON DELETE CASCADE
  )`);
  pgm.sql(`CREATE TABLE ai_tickets (
    id TEXT PRIMARY KEY, ticket_number TEXT NOT NULL UNIQUE, conversation_id TEXT,
    customer_user_id TEXT, customer_name TEXT NOT NULL, contact TEXT NOT NULL,
    subject TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL,
    priority TEXT NOT NULL CHECK(priority IN ('low','normal','high','urgent')),
    status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','triaged','assigned','in_progress','waiting_customer','resolved','closed')),
    scope_id TEXT, assigned_to TEXT, consent_recorded INTEGER NOT NULL CHECK(consent_recorded=1),
    created_at TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT ai_tickets_conversation_fk FOREIGN KEY(conversation_id) REFERENCES ai_conversations(id) ON DELETE SET NULL
  )`);
  pgm.sql(`CREATE TABLE ai_ticket_events (
    id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL, actor_id TEXT, event_type TEXT NOT NULL,
    from_status TEXT, to_status TEXT, note TEXT, created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT ai_ticket_events_ticket_fk FOREIGN KEY(ticket_id) REFERENCES ai_tickets(id) ON DELETE CASCADE
  )`);
  pgm.sql(`CREATE TABLE ai_agent_feedback (
    id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL, message_id TEXT,
    rating TEXT NOT NULL CHECK(rating IN ('helpful','not_helpful','incorrect')),
    reason TEXT, created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT ai_agent_feedback_conversation_fk FOREIGN KEY(conversation_id) REFERENCES ai_conversations(id) ON DELETE CASCADE,
    CONSTRAINT ai_agent_feedback_message_fk FOREIGN KEY(message_id) REFERENCES ai_messages(id) ON DELETE SET NULL
  )`);
  pgm.sql("ALTER TABLE order_inquiries ADD COLUMN ai_conversation_id TEXT");
  pgm.sql("ALTER TABLE order_inquiries ADD COLUMN ai_consent_recorded INTEGER NOT NULL DEFAULT 0 CHECK(ai_consent_recorded IN (0,1))");
  pgm.sql("CREATE INDEX order_inquiries_ai_conversation_idx ON order_inquiries(ai_conversation_id)");
  pgm.sql("CREATE INDEX ai_knowledge_sources_status_idx ON ai_knowledge_sources(status, category, updated_at)");
  pgm.sql("CREATE INDEX ai_knowledge_chunks_source_idx ON ai_knowledge_chunks(source_id, ordinal)");
  pgm.sql("CREATE INDEX ai_conversations_owner_idx ON ai_conversations(customer_user_id, updated_at)");
  pgm.sql("CREATE INDEX ai_messages_conversation_idx ON ai_messages(conversation_id, created_at)");
  pgm.sql("CREATE INDEX ai_tickets_queue_idx ON ai_tickets(status, priority, created_at)");
  pgm.sql("CREATE INDEX ai_tickets_owner_idx ON ai_tickets(customer_user_id, created_at)");
  pgm.sql("CREATE INDEX ai_ticket_events_ticket_idx ON ai_ticket_events(ticket_id, created_at)");
};

export const down = (pgm) => {
  pgm.sql("DROP INDEX order_inquiries_ai_conversation_idx");
  pgm.sql("ALTER TABLE order_inquiries DROP COLUMN ai_consent_recorded");
  pgm.sql("ALTER TABLE order_inquiries DROP COLUMN ai_conversation_id");
  pgm.sql("DROP TABLE ai_agent_feedback");
  pgm.sql("DROP TABLE ai_ticket_events");
  pgm.sql("DROP TABLE ai_tickets");
  pgm.sql("DROP TABLE ai_messages");
  pgm.sql("DROP TABLE ai_conversations");
  pgm.sql("DROP TABLE ai_knowledge_chunks");
  pgm.sql("DROP TABLE ai_knowledge_sources");
};
