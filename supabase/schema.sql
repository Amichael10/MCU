-- MCU Canvas Supabase schema (Postgres + pgvector)
-- Uses 768-dimensional vectors by default for Gemini embeddings (gemini-embedding-001).

create extension if not exists vector;

create table if not exists mcu_releases (
  id text primary key,
  title text not null,
  year integer not null,
  release_order integer not null unique,
  phase integer not null,
  saga text not null,
  kind text not null check (kind in ('film', 'show')),
  in_scope_for_v1 boolean not null default true
);

create table if not exists mcu_nodes (
  id text primary key,
  type text not null check (type in ('character', 'film', 'show', 'event', 'artifact', 'team', 'location')),
  label text not null,
  aliases text[] default '{}',
  short_description text not null,
  long_description text not null,
  image_url text,
  release_order integer,
  in_universe_date jsonb,
  phase integer not null,
  saga text not null default 'Infinity Saga',
  first_appearance text not null references mcu_releases(id),
  spoiler_level text not null default 'none',
  source_url text not null,
  source_license text not null default 'CC BY-SA 3.0'
);

create table if not exists mcu_edges (
  id text primary key,
  source text not null references mcu_nodes(id) on delete cascade,
  target text not null references mcu_nodes(id) on delete cascade,
  type text not null,
  label text,
  evidence text not null,
  source_url text not null,
  revealed_at text not null references mcu_releases(id)
);

create table if not exists mcu_text_chunks (
  id text primary key,
  node_ids text[] not null,
  text text not null,
  source_url text not null,
  revealed_at text not null references mcu_releases(id),
  embedding vector(768)
);

create index if not exists idx_mcu_chunks_embedding
  on mcu_text_chunks using ivfflat (embedding vector_cosine_ops)
  with (lists = 50);

create index if not exists idx_mcu_chunks_revealed_at
  on mcu_text_chunks (revealed_at);

-- Spoiler-safe vector retrieval RPC
create or replace function match_mcu_chunks (
  query_embedding vector(768),
  max_release_order integer,
  match_count integer default 8
)
returns table (
  id text,
  node_ids text[],
  text text,
  source_url text,
  revealed_at text,
  similarity float
)
language sql stable
as $$
  select
    c.id,
    c.node_ids,
    c.text,
    c.source_url,
    c.revealed_at,
    1 - (c.embedding <=> query_embedding) as similarity
  from mcu_text_chunks c
  join mcu_releases r on r.id = c.revealed_at
  where r.release_order <= max_release_order
  order by c.embedding <=> query_embedding
  limit match_count;
$$;
